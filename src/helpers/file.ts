export const downloadFile = (file: File) => {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  // Some browsers read the address after the click has returned
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
