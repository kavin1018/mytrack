 export default function formatToYMD(input: Date | string): string {
    let date: Date;

    // If already a Date object
    if (input instanceof Date) {
      date = input;
    } else {
      // If string in DD/MM/YYYY
      const [day, month, year] = input.split('/');
      date = new Date(Number(year), Number(month) - 1, Number(day));
    }

    // Format as YYYY-MM-DD
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');

    return `${yyyy}-${mm}-${dd}`;
  }