import * as fs from 'fs';
import serverConfig from '@config';
import type { Request } from 'express';

export const getFilename = (path: string) => {
  const slashParts = path.split('/');
  const fullname = slashParts[slashParts.length - 1] as string;

  const nameParts = fullname.split('.');
  const extension = nameParts.splice(-1, 1)[0] as string;
  const filename = nameParts.join('.');

  return { filename, extension };
};

export const moveFile = (path: string, newPath: string) => {
  return new Promise<void>((resolve, reject) => {
    fs.rename(path, newPath, err => {
      if (err) reject(err);
      else resolve();
    });
  });
};

export const removeFile = (path: string) => {
  return new Promise<void>((resolve, reject) => {
    fs.unlink(path, err => {
      if (err) reject(err);
      else resolve();
    });
  });
};

export const removeFiles = (paths: string[]) => {
  return Promise.allSettled(paths.map(path => removeFile(path)));
};

export const getFileUrl = (fileId: string | number) => {
  const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
  return `${protocol}://${process.env.HOST}${serverConfig.API_PATH}/files/${fileId}/d`;
};

/**
 * Remove all the uploaded files. This function can be used at
 * the catch block of a controller. It delete all the files located
 * at `req.file` & `req.files`.
 */
export const removeUploadedFiles = async (req: Request) => {
  try {
    const rf = req.file;
    const rfs = req.files;

    let paths: string[] = [];

    if (rf) {
      paths.push(rf.path);
    }

    if (rfs) {
      if (Array.isArray(rfs)) {
        paths = [...paths, ...rfs.map(rf => rf.path)];
      } else {
        for (const [key, value] of Object.entries(rfs)) {
          if (!value) continue;
          if (value.length === 0) continue;

          paths = [...paths, ...value.map(v => v.path)];
        }
      }
    }

    if (paths.length > 0) {
      await removeFiles(paths);
    }

    return null;
  } catch (err) {
    return err as Error;
  }
};

export const deleteFiles = (
  files: string[],
  callback: (error: Error | null) => void
): void => {
  setTimeout(() => {
    let i = files.length;
    files.forEach(filepath => {
      fs.unlink(filepath, err => {
        i--;
        if (err) {
          callback(err);
        } else if (i <= 0) {
          callback(null);
        }
      });
    });
  }, 1000);
};
