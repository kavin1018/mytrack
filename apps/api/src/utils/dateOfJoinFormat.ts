// utils/dateformate.ts

export const dateOfJoinFormat = (dateJoin: Date): string => {
    if(!dateJoin){
        return "";
    }
    // Get the components of the date
    const day = String(dateJoin.getDate()).padStart(2, '0');
    const month = String(dateJoin.getMonth() + 1).padStart(2, '0'); // Adding 1 because months are zero-based
    const year = dateJoin.getFullYear();
    // const hours = String(dataJoin.getHours()).padStart(2, '0');
    // const minutes = String(dataJoin.getMinutes()).padStart(2, '0');
    // const seconds = String(dataJoin.getSeconds()).padStart(2, '0');

    // Create the formatted date string
    const formattedDate = `${day}/${month}/${year}`;

    return formattedDate;
};
