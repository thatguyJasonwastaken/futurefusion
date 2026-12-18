const cameraButton = document.querySelector("#camera-button");
const uploadButton = document.querySelector("#upload-button");
const fileInput = document.querySelector("#file-input");
const classifyButton = document.querySelector("#classify-button");
const camera = document.querySelector("#camera");
const photo = document.querySelector("#photo");
const canvas = document.querySelector("#canvas");
const emptyState = document.querySelector("#empty-state");
const previewBadge = document.querySelector("#preview-badge");
const resultContent = document.querySelector("#result-content");

let selectedImage = null;
let cameraStream = null;

function showImage(blob) {
  if (selectedImage) URL.revokeObjectURL(selectedImage);
  selectedImage = URL.createObjectURL(blob);
  photo.src = selectedImage;
  photo.hidden = false;
  camera.hidden = true;
  emptyState.hidden = true;
  previewBadge.hidden = false;
  classifyButton.disabled = false;
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
    camera.srcObject = null;
    cameraButton.querySelector("span").textContent = "Take a photo";
  }
  resultContent.innerHTML = `
    <div class="result-placeholder">
      <div class="orbit" aria-hidden="true"><span></span><i></i></div>
      <strong>Ready when you are</strong>
      <p>Add a photo, then run the demo to see a sample result.</p>
    </div>`;
}

uploadButton.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showError("Please choose an image file.");
    return;
  }
  showImage(file);
});

cameraButton.addEventListener("click", async () => {
  if (cameraStream) {
    const context = canvas.getContext("2d");
    canvas.width = camera.videoWidth;
    canvas.height = camera.videoHeight;
    context.drawImage(camera, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) showImage(blob);
      else showError("Could not capture that photo. Please try again.");
    }, "image/jpeg", 0.9);
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    showError("Camera access is not available here. Try uploading an image instead.");
    return;
  }

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    camera.srcObject = cameraStream;
    camera.hidden = false;
    photo.hidden = true;
    emptyState.hidden = true;
    previewBadge.hidden = true;
    cameraButton.querySelector("span").textContent = "Capture photo";
  } catch (error) {
    showError(error.name === "NotAllowedError"
      ? "Camera permission was denied. You can still upload an image."
      : "Could not open the camera. You can still upload an image.");
  }
});

classifyButton.addEventListener("click", async () => {
  if (!selectedImage) return;

  const blob = await fetch(selectedImage).then((response) => response.blob());
  classifyButton.disabled = true;
  resultContent.innerHTML = '<div class="loading"><span class="spinner"></span> Creating a demo result…</div>';

  try {
    const response = await fetch("/api/classify", {
      method: "POST",
      headers: { "Content-Type": blob.type || "image/jpeg" },
      body: blob,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Classification failed.");
    renderResult(result);
  } catch (error) {
    showError(error.message || "Could not create a result. Please try again.");
  } finally {
    classifyButton.disabled = false;
  }
});

function renderResult(result) {
  resultContent.innerHTML = `
    <div class="result-output">
      <div class="result-kicker">SAMPLE BODY-PART LABEL</div>
      <div class="result-label">${escapeHtml(result.label)}</div>
      <div class="confidence-row"><span>Example score</span><strong>${result.confidence}%</strong></div>
      <div class="confidence-track" aria-label="Example score ${result.confidence}%">
        <div class="confidence-fill" style="width: ${result.confidence}%"></div>
      </div>
      <p class="mock-note">This is a placeholder result, not a prediction. No image recognition model is connected.</p>
    </div>`;
}

function showError(message) {
  resultContent.innerHTML = `<p class="error-message">${escapeHtml(message)}</p>`;
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

window.addEventListener("beforeunload", () => {
  if (selectedImage) URL.revokeObjectURL(selectedImage);
  if (cameraStream) cameraStream.getTracks().forEach((track) => track.stop());
});
