export const formatPeso = (amount: number) => '₱' + Math.round(amount).toLocaleString('en-PH')
