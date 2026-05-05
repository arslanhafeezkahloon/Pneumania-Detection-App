/* main.js — upload page interactions */

const dropzone   = document.getElementById('dropzone');
const fileInput  = document.getElementById('fileInput');
const previewBox = document.getElementById('previewBox');
const previewImg = document.getElementById('previewImg');
const previewName= document.getElementById('previewName');
const submitBtn  = document.getElementById('submitBtn');
const removeBtn  = document.getElementById('removeBtn');
const uploadForm = document.getElementById('uploadForm');

if (fileInput) {

    fileInput.addEventListener('change', function () {
        if (this.files[0]) showPreview(this.files[0]);
    });

    dropzone.addEventListener('dragover', function (e) {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', function () {
        dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', function (e) {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file) {
            const dt = new DataTransfer();
            dt.items.add(file);
            fileInput.files = dt.files;
            showPreview(file);
        }
    });

    if (removeBtn) {
        removeBtn.addEventListener('click', function () {
            fileInput.value = '';
            previewBox.style.display = 'none';
            submitBtn.disabled = true;
            dropzone.style.display = 'block';
        });
    }

    if (uploadForm) {
        uploadForm.addEventListener('submit', function () {
            const text   = submitBtn.querySelector('.btn__text');
            const icon   = submitBtn.querySelector('.btn__icon');
            const loader = submitBtn.querySelector('.btn__loader');
            if (text)   text.style.display   = 'none';
            if (icon)   icon.style.display   = 'none';
            if (loader) loader.style.display = 'inline-flex';
            submitBtn.disabled = true;
        });
    }
}

function showPreview(file) {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowed.includes(file.type)) {
        alert('Please select a JPG or PNG image.');
        return;
    }
    const reader = new FileReader();
    reader.onload = function (e) {
        previewImg.src = e.target.result;
        previewName.textContent = file.name + '  (' + fmtSize(file.size) + ')';
        previewBox.style.display = 'block';
        dropzone.style.display   = 'none';
        submitBtn.disabled       = false;
    };
    reader.readAsDataURL(file);
}

function fmtSize(b) {
    if (b < 1024)        return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(1) + ' MB';
}
