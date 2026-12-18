# Futurefusion

A small Python web app that demonstrates a body-part image-classification flow. It includes camera capture, image upload, a preview, and a sample result.

> **Demo only:** no image-recognition model or dataset is included. The displayed body-part label and score are generated from the image bytes to make the interaction testable; they are not a prediction and must not be used for medical decisions.

## Run locally

Requires Python 3.9 or newer. No third-party packages are needed.

```bash
python3 app.py
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Camera access works on localhost when your browser grants permission; you can also upload an image. Images are handled by the local server and are not written to disk. Uploads are limited to 8 MB.

## Run tests

```bash
python3 -m unittest discover -s tests
```
