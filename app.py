"""
Pneumonia Detection Web App
Run: python app.py
Open: http://127.0.0.1:5000
"""

import os
import uuid
import base64
import json
from flask import Flask, render_template, request, redirect, url_for, send_from_directory, jsonify

# ── lazy-load heavy imports so the server starts even if TF has issues ────────
model    = None
predict  = None
preprocess = None

app = Flask(__name__)

MODEL_PATH    = os.path.join(os.path.dirname(__file__), '..', 'pneumonia_model.h5')
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'static', 'uploads')
ALLOWED_EXTS  = {'jpg', 'jpeg', 'png'}

app.config['MAX_CONTENT_LENGTH'] = 10 * 1024 * 1024
app.config['UPLOAD_FOLDER']      = UPLOAD_FOLDER
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


def load_model_once():
    """Load model and prediction helpers on first request."""
    global model, predict, preprocess
    if model is not None:
        return True
    try:
        import tensorflow as tf
        from predict import preprocess as _pre, predict as _pred
        model     = tf.keras.models.load_model(MODEL_PATH)
        preprocess = _pre
        predict    = _pred
        print("Model loaded:", model.input_shape, "->", model.output_shape)
        return True
    except Exception as e:
        print("Model load error:", e)
        return False


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTS


def save_file(file):
    ext  = file.filename.rsplit('.', 1)[1].lower()
    name = uuid.uuid4().hex[:12] + '.' + ext
    file.save(os.path.join(app.config['UPLOAD_FOLDER'], name))
    return name


def cleanup_uploads(max_files=50):
    folder = app.config['UPLOAD_FOLDER']
    files  = sorted(
        [os.path.join(folder, f) for f in os.listdir(folder)
         if os.path.isfile(os.path.join(folder, f))],
        key=os.path.getmtime
    )
    while len(files) > max_files:
        os.remove(files.pop(0))


# ── Routes ────────────────────────────────────────────────────────────────────

@app.route('/')
def home():
    ok = load_model_once()
    return render_template('index.html', model_loaded=ok)


@app.route('/upload', methods=['POST'])
def upload():
    ok = load_model_once()
    if 'file' not in request.files or request.files['file'].filename == '':
        return render_template('index.html', error='No file selected.', model_loaded=ok)
    file = request.files['file']
    if not allowed_file(file.filename):
        return render_template('index.html', error='Please upload a JPG or PNG image.', model_loaded=ok)
    try:
        filename = save_file(file)
        cleanup_uploads()
        return redirect(url_for('preview', filename=filename))
    except Exception as e:
        return render_template('index.html', error=f'Upload failed: {e}', model_loaded=ok)


@app.route('/preview/<filename>')
def preview(filename):
    ok = load_model_once()
    path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    if not os.path.isfile(path):
        return render_template('index.html', error='Image not found. Please upload again.', model_loaded=ok)
    image_url = url_for('static', filename='uploads/' + filename)
    return render_template('preview.html', filename=filename, image_url=image_url, model_loaded=ok)


@app.route('/predict/<filename>', methods=['POST'])
def predict_route(filename):
    ok = load_model_once()
    if not ok or model is None:
        return render_template('index.html',
                               error='Model not loaded. Check pneumonia_model.h5 exists one folder above flask_app.',
                               model_loaded=False)
    path      = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    image_url = url_for('static', filename='uploads/' + filename)
    if not os.path.isfile(path):
        return render_template('index.html', error='Image not found. Please upload again.', model_loaded=True)
    try:
        img_array, steps_info = preprocess(path)
        result                = predict(model, img_array)
        return render_template('result.html',
                               result=result, steps_info=steps_info,
                               image_url=image_url, filename=filename)
    except Exception as e:
        return render_template('index.html', error=f'Prediction failed: {e}', model_loaded=True)


@app.route('/api/image-data/<filename>')
def image_data(filename):
    """
    Return real image data + preprocessing info as JSON for the React breakdown page.
    The React app calls this endpoint to get the actual uploaded image and its stats.
    """
    path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    if not os.path.isfile(path):
        return jsonify({'error': 'File not found'}), 404

    try:
        from PIL import Image
        import numpy as np

        # Open original image and collect its real metadata
        img_orig = Image.open(path)
        orig_w, orig_h = img_orig.size
        orig_mode      = img_orig.mode
        file_size_kb   = round(os.path.getsize(path) / 1024, 1)

        # Encode original image as base64 for display
        with open(path, 'rb') as f:
            orig_b64 = base64.b64encode(f.read()).decode('utf-8')

        # Run the actual preprocessing steps and capture intermediate state
        img_rgb = img_orig.convert('RGB')

        # Resize to 224×224
        img_resized = img_rgb.resize((224, 224))

        # Encode resized image as base64
        import io
        buf = io.BytesIO()
        img_resized.save(buf, format='JPEG', quality=85)
        resized_b64 = base64.b64encode(buf.getvalue()).decode('utf-8')

        # Convert to array and get real pixel stats
        arr_raw  = np.array(img_resized, dtype=np.float32)
        arr_norm = arr_raw / 255.0

        # Sample 8 real pixel values from the centre of the image
        cy, cx = 112, 112
        raw_samples  = [int(arr_raw[cy + i, cx + i, 0])  for i in range(-4, 4)]
        norm_samples = [round(float(arr_norm[cy + i, cx + i, 0]), 4) for i in range(-4, 4)]

        # Read first 36 bytes of the file as hex (JPEG header)
        with open(path, 'rb') as f:
            header_bytes = f.read(36)
        hex_groups = [header_bytes[i:i+4].hex().upper() for i in range(0, len(header_bytes), 4)]
        hex_display = [' '.join([g[j:j+2] for j in range(0, len(g), 2)]) for g in hex_groups]

        return jsonify({
            'filename'     : filename,
            'orig_b64'     : orig_b64,
            'resized_b64'  : resized_b64,
            'orig_width'   : orig_w,
            'orig_height'  : orig_h,
            'orig_mode'    : orig_mode,
            'file_size_kb' : file_size_kb,
            'pixel_min_raw': round(float(arr_raw.min()), 1),
            'pixel_max_raw': round(float(arr_raw.max()), 1),
            'pixel_min_norm': round(float(arr_norm.min()), 4),
            'pixel_max_norm': round(float(arr_norm.max()), 4),
            'raw_samples'  : raw_samples,
            'norm_samples' : norm_samples,
            'header_hex'   : hex_display[:9],
            'final_shape'  : f'(1, 224, 224, 3)',
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/process-breakdown')
@app.route('/process-breakdown/')
def process_breakdown():
    """Serve the React Process Breakdown SPA."""
    dist = os.path.join(os.path.dirname(__file__), 'static', 'process-breakdown', 'dist')
    return send_from_directory(dist, 'index.html')


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
