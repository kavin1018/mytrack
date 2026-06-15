/**
 * Interface for generic object with string keys
 */
interface SearchableObject {
    [key: string]: any;
  }
  
  /**
   * Searches across all keys in an array of objects for a given keyword
   * @param data Array of objects to search through
   * @param keyword Search term to look for
   * @returns Filtered array of objects that match the search term
   */
  export const searchAcrossAllKeys = <T extends SearchableObject>(data: T[],keyword?: string | null): T[] => {
    // Return original data if keyword is empty or not a string
    if (!keyword || typeof keyword !== 'string') {
      return data;
    }
  
    const searchTerm = keyword.toLowerCase();
  
    return data.filter((item) => {
      // Check each key in the object
      return Object.keys(item).some((key) => {
        const value = item[key];
  
        // Skip null or undefined values
        if (value == null) {
          return false;
        }
  
        // Handle different value types
        try {
          // Convert value to string and search
          return value.toString().toLowerCase().includes(searchTerm);
        } catch (error) {
          // If toString() fails, skip this value
          return false;
        }
      });
    });
  };