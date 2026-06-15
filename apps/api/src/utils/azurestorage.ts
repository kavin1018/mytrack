import { BlobServiceClient, StorageSharedKeyCredential, BlobSASPermissions, generateBlobSASQueryParameters } from "@azure/storage-blob";
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

interface AzureStorageConfig {
    accountName: string;
    accountKey: string;
    containerName: string;
}

// Function to generate a unique blob name
function generateBlobName(originalName: string): string {
    const hash = crypto.createHash('md5').update(`${Date.now()}-${originalName}`).digest('hex');
    return `${hash}${path.extname(originalName)}`;
}

export class AzureStorageService {
    private blobServiceClient: BlobServiceClient;
    private containerName: string;
    private credential: StorageSharedKeyCredential;

    constructor(config: AzureStorageConfig) {
        this.credential = new StorageSharedKeyCredential(
            config.accountName,
            config.accountKey
        );

        this.blobServiceClient = new BlobServiceClient(
            `https://${config.accountName}.blob.core.windows.net`,
            this.credential
        );

        this.containerName = config.containerName;
    }

    private async generateSasUrl(blobName: string, expiryYears: number = 100): Promise<string> {
        const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
        const blobClient = containerClient.getBlobClient(blobName);

        const permissions = new BlobSASPermissions();
        permissions.read = true;

        // Add 5 minute buffer to account for clock skew
        const startTime = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes in the past
        const expiryTime = new Date(Date.now() + expiryYears * 365 * 24 * 60 * 60 * 1000);

        const sasToken = generateBlobSASQueryParameters({
            containerName: this.containerName,
            blobName: blobName,
            permissions: permissions,
            startsOn: startTime,
            expiresOn: expiryTime,
        }, this.credential);

        return `${blobClient.url}?${sasToken}`;
    }

    async generateSasToken(blobName: any): Promise<string> {
        const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
        const blobClient = containerClient.getBlobClient(blobName);
       
        // Generate SAS token with read permissions that expires in 1 hour
        const sasToken = await blobClient.generateSasUrl({
            permissions: BlobSASPermissions.from({ read: true }),
            startsOn: new Date(),
            expiresOn: new Date(new Date().valueOf() + 3600 * 1000), // 1 hour from now
        });
   
        return sasToken;
    }

    async uploadMultipleImages(files: Express.Multer.File[]): Promise<{ url: string; filename: string }[]> {
        try {
            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            await containerClient.createIfNotExists();
    
            const uploadPromises = files.map(async (file) => {
                if (!file) {
                    throw new Error('File is undefined or null');
                }

                const blobName = generateBlobName(file.originalname);
                const blockBlobClient = containerClient.getBlockBlobClient(blobName);
                
                // Check if we have a buffer (memory storage) or a path (disk storage)
                if (file.buffer) {
                    // Handle file from memory storage
                    await blockBlobClient.uploadData(file.buffer, {
                        blobHTTPHeaders: {
                            blobContentType: file.mimetype,
                            blobCacheControl: 'private, no-cache',
                            blobContentDisposition: `inline; filename="${file.originalname}"`,
                        },
                    });
                } else if (file.path) {
                    // Handle file from disk storage
                    await blockBlobClient.uploadFile(file.path, {
                        blobHTTPHeaders: {
                            blobContentType: file.mimetype,
                            blobCacheControl: 'private, no-cache',
                            blobContentDisposition: `inline; filename="${file.originalname}"`,
                        },
                    });
    
                    await fs.promises.unlink(file.path).catch(() => null);
                } else {
                    throw new Error('File has neither buffer nor path property');
                }
    
                // Generate SAS URL instead of base URL
                const fileUrl = await this.generateSasUrl(blobName);
                return { url: fileUrl, filename: file.originalname };
            });
    
            return await Promise.all(uploadPromises);
        } catch (error) {
            console.error('Error in uploadMultipleImages:', error);
            throw error;
        }
    }
    

    async uploadImage(file: Express.Multer.File): Promise<{ url: string; filename: string }> {
        try {
            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            await containerClient.createIfNotExists();
    
            const blobName = generateBlobName(file.originalname);
            const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    
            await blockBlobClient.uploadFile(file.path, {
                blobHTTPHeaders: {
                    blobContentType: file.mimetype,
                    blobCacheControl: 'private, no-cache',
                    blobContentDisposition: `inline; filename="${file.originalname}"`,
                },
            });
    
            await fs.promises.unlink(file.path);
    
            // FIXED: Generate SAS URL instead of base URL
            const fileUrl = await this.generateSasUrl(blobName);
    
            return { url: fileUrl, filename: file.originalname };
        } catch (error) {
            try {
                await fs.promises.unlink(file.path);
            } catch (unlinkError) {
                console.warn('Warning: Could not delete temporary file:', unlinkError);
            }
            console.error('Error uploading to Azure Blob Storage:', error);
            throw new Error('Failed to upload image to Azure Blob Storage');
        }
    }

    async uploadLocalFile(filePath: string, blobName?: string, contentType?: string): Promise<{ url: string; filename: string }> {
        try {
            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            await containerClient.createIfNotExists();

            const originalName = path.basename(filePath);
            // Use provided blobName or generate a unique one
            const finalBlobName = blobName || generateBlobName(originalName);
            const blockBlobClient = containerClient.getBlockBlobClient(finalBlobName);

            console.log(`Uploading file to Azure: ${finalBlobName}`);

            await blockBlobClient.uploadFile(filePath, {
                blobHTTPHeaders: {
                    blobContentType: contentType || 'application/octet-stream',
                    blobCacheControl: 'private, no-cache',
                    blobContentDisposition: `inline; filename="${originalName}"`,
                },
            });

            // FIXED: Generate SAS URL with long expiry (100 years)
            const fileUrl = await this.generateSasUrl(finalBlobName, 100);
            
            console.log(`File uploaded successfully. SAS URL generated: ${fileUrl.substring(0, 100)}...`);

            return { url: fileUrl, filename: originalName };
        } catch (error) {
            console.error('Error uploading local file to Azure Blob Storage:', error);
            throw new Error('Failed to upload local file to Azure Blob Storage');
        }
    }

    // NEW: Method to check if blob exists
    async blobExists(blobName: string): Promise<boolean> {
        try {
            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            const blockBlobClient = containerClient.getBlockBlobClient(blobName);
            return await blockBlobClient.exists();
        } catch (error) {
            console.error('Error checking blob existence:', error);
            return false;
        }
    }

    // NEW: Method to delete a blob
    async deleteBlob(blobName: string): Promise<void> {
        try {
            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            const blockBlobClient = containerClient.getBlockBlobClient(blobName);
            await blockBlobClient.deleteIfExists();
            console.log(`Blob deleted: ${blobName}`);
        } catch (error) {
            console.error('Error deleting blob:', error);
            throw error;
        }
    }
}

export const azureStorageConfig: AzureStorageConfig = {
    accountName: process.env.IMGACCOUNTNAME?.trim() || '',
    accountKey: process.env.IMGACCOUNTKEY?.trim() || '',
    containerName: process.env.IMGCONTAINERNAME?.trim() || ''
};

export const azureStorageService = new AzureStorageService(azureStorageConfig);