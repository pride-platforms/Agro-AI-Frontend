const MAX_DIMENSION = 768;
const START_QUALITY = 0.55;
const MIN_QUALITY = 0.3;
const TARGET_LENGTH = 350000;
const MAX_LENGTH = 400000;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onerror = () => reject(new Error("Invalid image."));
    image.onload = () => resolve(image);
    image.src = source;
  });
}

// Shrinks a photo and returns it as a small JPEG data URL that is safe to
// store in Firestore and send to the AI.
export async function compressImage(file) {
  const image = await loadImage(await readFileAsDataUrl(file));

  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.width, image.height));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Image processing unavailable.");
  }

  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  let quality = START_QUALITY;
  let result = canvas.toDataURL("image/jpeg", quality);

  while (result.length > TARGET_LENGTH && quality > MIN_QUALITY) {
    quality -= 0.05;
    result = canvas.toDataURL("image/jpeg", quality);
  }

  if (result.length > MAX_LENGTH) {
    throw new Error("Image is too large. Choose a smaller image.");
  }

  return result;
}
