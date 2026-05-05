"""
predict.py — Preprocessing & Prediction Pipeline
==================================================
This module contains ONLY the preprocessing and prediction logic,
kept completely separate from Flask routing code in app.py.

Why a separate file?
    - Easier to read and test
    - The preprocessing steps are clearly visible in one place
    - If you change the model, you only edit this file

CRITICAL RULE:
    Every step here must be IDENTICAL to what was done in the
    Colab training notebook. If even one step differs, the model
    will receive data in a different format than it was trained on
    and predictions will be wrong.

Training notebook used (Step 5):
    ImageDataGenerator(rescale=1.0/255)
    flow_from_directory(target_size=(224,224), color_mode='rgb')
"""

import numpy as np
from PIL import Image


# ─────────────────────────────────────────────────────────────────────────────
# CONSTANTS — must match training exactly
# ─────────────────────────────────────────────────────────────────────────────

IMG_WIDTH  = 224          # training used target_size=(224, 224)
IMG_HEIGHT = 224
IMG_SIZE   = (IMG_WIDTH, IMG_HEIGHT)

RESCALE    = 1.0 / 255.0  # training used rescale=1.0/255

THRESHOLD  = 0.5          # probability >= 0.5 → PNEUMONIA
                          # probability <  0.5 → NORMAL

CLASS_NAMES = {
    0: 'NORMAL',
    1: 'PNEUMONIA',
}


# ─────────────────────────────────────────────────────────────────────────────
# STEP-BY-STEP PREPROCESSING
# ─────────────────────────────────────────────────────────────────────────────

def load_image(image_path):
    """
    STEP 1 — Load the image from disk.

    PIL.Image.open() reads the file and returns a PIL Image object.
    The image is NOT yet resized or converted — it is in its original state.

    Args:
        image_path : str — full path to the saved image file

    Returns:
        PIL.Image object in its original format
    """
    img = Image.open(image_path)
    return img


def convert_to_rgb(img):
    """
    STEP 2 — Convert image to RGB (3 channels).

    WHY THIS MATTERS:
        Chest X-rays are often saved as grayscale (mode 'L' = 1 channel).
        Some PNGs have an alpha channel (mode 'RGBA' = 4 channels).
        Our model was trained on RGB images (3 channels).

        If we feed a 1-channel or 4-channel image to the model,
        the shapes won't match and we'll get an error.

        convert('RGB') handles all cases:
            'L'    (grayscale)  → duplicates the 1 channel into 3
            'RGBA' (with alpha) → drops the alpha channel
            'RGB'  (already)    → no change
            'P'    (palette)    → converts to RGB

    Training equivalent:
        color_mode='rgb' in flow_from_directory()

    Args:
        img : PIL.Image

    Returns:
        PIL.Image in RGB mode (3 channels guaranteed)
    """
    return img.convert('RGB')


def resize_image(img):
    """
    STEP 3 — Resize to 224 × 224 pixels.

    WHY THIS MATTERS:
        The model's first layer has a fixed input shape: (224, 224, 3).
        If we feed an image of any other size, the shapes won't match.
        Every image must be exactly 224 × 224 before going into the model.

        PIL uses (width, height) order for resize().
        NumPy uses (height, width, channels) order for arrays.
        Both refer to the same 224×224 size — just different conventions.

    Training equivalent:
        target_size=(224, 224) in flow_from_directory()

    Args:
        img : PIL.Image in RGB mode

    Returns:
        PIL.Image resized to exactly 224 × 224 pixels
    """
    return img.resize(IMG_SIZE)   # IMG_SIZE = (224, 224)


def to_array(img):
    """
    STEP 4 — Convert PIL Image to a NumPy array.

    WHY THIS MATTERS:
        The model works with numbers, not PIL Image objects.
        np.array() converts the image into a 3D grid of numbers.

        Shape after conversion: (224, 224, 3)
            224 = height (rows of pixels)
            224 = width  (columns of pixels)
              3 = channels (R, G, B values per pixel)

        Values at this point: integers from 0 to 255
            0   = black pixel
            255 = white pixel

    Args:
        img : PIL.Image resized to 224×224

    Returns:
        numpy array, shape (224, 224, 3), dtype float32, values 0–255
    """
    return np.array(img, dtype=np.float32)


def normalize(img_array):
    """
    STEP 5 — Normalize pixel values from [0, 255] to [0.0, 1.0].

    WHY THIS MATTERS:
        Raw pixel values are integers 0–255. Large numbers make it
        harder for neural networks to learn — gradients can become
        unstable. Dividing by 255 scales everything to [0.0, 1.0].

        This is the MOST IMPORTANT step to match exactly.
        If training used rescale=1/255 and we forget to divide here,
        the model receives values 255× larger than it expects.
        The prediction will be completely wrong.

    Training equivalent:
        rescale=1.0/255 in ImageDataGenerator()

    Before: pixel value 200  →  After: 200 / 255 = 0.784
    Before: pixel value   0  →  After:   0 / 255 = 0.000
    Before: pixel value 255  →  After: 255 / 255 = 1.000

    Args:
        img_array : numpy array, shape (224, 224, 3), values 0–255

    Returns:
        numpy array, shape (224, 224, 3), values 0.0–1.0
    """
    return img_array * RESCALE    # RESCALE = 1.0 / 255.0


def add_batch_dimension(img_array):
    """
    STEP 6 — Add a batch dimension.

    WHY THIS MATTERS:
        model.predict() always expects a BATCH of images, not a single image.
        The expected input shape is: (batch_size, height, width, channels)

        Our single image has shape: (224, 224, 3)
        We need shape:              (1, 224, 224, 3)

        np.expand_dims(array, axis=0) inserts a new dimension at position 0.
        This turns our single image into a "batch of 1 image".

    Training equivalent:
        flow_from_directory() automatically batches images.
        Here we manually create a batch of size 1.

    Args:
        img_array : numpy array, shape (224, 224, 3)

    Returns:
        numpy array, shape (1, 224, 224, 3)
    """
    return np.expand_dims(img_array, axis=0)


def preprocess(image_path):
    """
    Run all 6 preprocessing steps in order.

    This is the main function called by app.py.
    It chains all steps together and returns the final array
    ready for model.predict().

    Full pipeline:
        image file
            → load_image()          PIL Image (original size, original mode)
            → convert_to_rgb()      PIL Image (RGB, original size)
            → resize_image()        PIL Image (RGB, 224×224)
            → to_array()            numpy (224, 224, 3), values 0–255
            → normalize()           numpy (224, 224, 3), values 0.0–1.0
            → add_batch_dimension() numpy (1, 224, 224, 3), values 0.0–1.0
                                         ↑
                                    ready for model.predict()

    Args:
        image_path : str — full path to the saved image file

    Returns:
        img_array  : numpy array, shape (1, 224, 224, 3), values 0.0–1.0
        steps_info : dict — details about each step (for display in result page)
    """
    # Load
    img = load_image(image_path)
    original_size = img.size          # (width, height) before any changes
    original_mode = img.mode          # e.g. 'L', 'RGB', 'RGBA'

    # Convert
    img = convert_to_rgb(img)

    # Resize
    img = resize_image(img)

    # To array
    img_array = to_array(img)
    pixel_min_raw = float(img_array.min())
    pixel_max_raw = float(img_array.max())

    # Normalize
    img_array = normalize(img_array)
    pixel_min_norm = float(img_array.min())
    pixel_max_norm = float(img_array.max())

    # Add batch dimension
    img_array = add_batch_dimension(img_array)

    # Collect step info for display on the result page
    steps_info = {
        'original_size' : f'{original_size[0]} × {original_size[1]} px',
        'original_mode' : original_mode,
        'resized_to'    : f'{IMG_WIDTH} × {IMG_HEIGHT} px',
        'pixel_before'  : f'{pixel_min_raw:.0f} – {pixel_max_raw:.0f}',
        'pixel_after'   : f'{pixel_min_norm:.3f} – {pixel_max_norm:.3f}',
        'final_shape'   : str(img_array.shape),
    }

    return img_array, steps_info


# ─────────────────────────────────────────────────────────────────────────────
# PREDICTION
# ─────────────────────────────────────────────────────────────────────────────

def predict(model, img_array):
    """
    Run model.predict() and interpret the output.

    HOW THE MODEL OUTPUT WORKS:
        Our model's last layer is:
            Dense(1, activation='sigmoid')

        sigmoid always outputs a value between 0.0 and 1.0.
        This value is the PROBABILITY that the image shows PNEUMONIA.

        model.predict() returns shape (1, 1) — a 2D array.
        [0][0] extracts the single float value from it.

    DECISION RULE:
        probability >= 0.5  →  PNEUMONIA  (label = 1)
        probability <  0.5  →  NORMAL     (label = 0)

        The threshold 0.5 is the standard midpoint.
        You could lower it (e.g. 0.4) to catch more pneumonia cases
        at the cost of more false alarms.

    CONFIDENCE:
        For PNEUMONIA: confidence = probability
            e.g. probability = 0.92 → 92% confident it's PNEUMONIA

        For NORMAL: confidence = 1 - probability
            e.g. probability = 0.08 → 1 - 0.08 = 0.92 → 92% confident it's NORMAL

    Args:
        model     : loaded Keras model
        img_array : numpy array, shape (1, 224, 224, 3)

    Returns:
        dict with:
            label       : 'NORMAL' or 'PNEUMONIA'
            confidence  : float, percentage e.g. 92.45
            probability : float, raw model output e.g. 0.9245
            verdict     : plain-English sentence
    """
    # Run the model — returns [[probability]]
    raw_output  = model.predict(img_array, verbose=0)
    probability = float(raw_output[0][0])

    # Apply threshold
    if probability >= THRESHOLD:
        label      = 'PNEUMONIA'
        confidence = probability
    else:
        label      = 'NORMAL'
        confidence = 1.0 - probability

    # Plain-English verdict
    if label == 'PNEUMONIA':
        verdict = (f'The model detected signs consistent with pneumonia '
                   f'({confidence*100:.1f}% confidence).')
    else:
        verdict = (f'The model found no signs of pneumonia '
                   f'({confidence*100:.1f}% confidence).')

    return {
        'label'      : label,
        'confidence' : round(confidence * 100, 2),
        'probability': round(probability, 4),
        'verdict'    : verdict,
    }
