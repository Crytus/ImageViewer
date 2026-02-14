// 画像データを管理
const state = {
    images: [],
    currentIndex: 0,
    selectedIndex: 0,  // グリッド表示での選択インデックス
    maxImages: 10,
    draggedIndex: null  // ドラッグ中の画像インデックス
};

// DOM要素
const elements = {
    fileInput: null,
    clearAll: null,
    dropZone: null,
    imageGrid: null,
    gridView: null,
    singleView: null,
    singleImage: null,
    singleImageFilename: null,
    imageCounter: null,
    prevBtn: null,
    nextBtn: null,
    backToGrid: null,
    thumbnailStrip: null
};

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    initElements();
    initEventListeners();
});

function initElements() {
    elements.fileInput = document.getElementById('fileInput');
    elements.clearAll = document.getElementById('clearAll');
    elements.dropZone = document.getElementById('dropZone');
    elements.imageGrid = document.getElementById('imageGrid');
    elements.gridView = document.getElementById('gridView');
    elements.singleView = document.getElementById('singleView');
    elements.singleImage = document.getElementById('singleImage');
    elements.singleImageFilename = document.getElementById('singleImageFilename');
    elements.imageCounter = document.getElementById('imageCounter');
    elements.prevBtn = document.getElementById('prevImage');
    elements.nextBtn = document.getElementById('nextImage');
    elements.backToGrid = document.getElementById('backToGrid');
    elements.thumbnailStrip = document.getElementById('thumbnailStrip');
}

function initEventListeners() {
    // ファイル入力
    elements.fileInput.addEventListener('change', handleFileSelect);

    // クリアボタン
    elements.clearAll.addEventListener('click', clearAllImages);

    // ドラッグ＆ドロップ
    elements.dropZone.addEventListener('dragover', handleDragOver);
    elements.dropZone.addEventListener('dragleave', handleDragLeave);
    elements.dropZone.addEventListener('drop', handleDrop);

    // グリッドへのドロップも許可
    elements.gridView.addEventListener('dragover', handleDragOver);
    elements.gridView.addEventListener('dragleave', handleDragLeave);
    elements.gridView.addEventListener('drop', handleDrop);

    // 単一表示モードのナビゲーション
    elements.prevBtn.addEventListener('click', showPrevImage);
    elements.nextBtn.addEventListener('click', showNextImage);
    elements.backToGrid.addEventListener('click', showGridView);

    // キーボードナビゲーション
    document.addEventListener('keydown', handleKeyDown);
}

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    elements.dropZone.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    elements.dropZone.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    elements.dropZone.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    addImages(files);
}

function handleFileSelect(e) {
    const files = e.target.files;
    addImages(files);
    e.target.value = ''; // リセットして同じファイルを再選択可能に
}

function addImages(files) {
    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));

    for (const file of imageFiles) {
        if (state.images.length >= state.maxImages) {
            alert(`最大${state.maxImages}枚までです`);
            break;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            state.images.push({
                src: e.target.result,
                name: file.name
            });
            renderGrid();
        };
        reader.readAsDataURL(file);
    }
}

function renderGrid() {
    const count = state.images.length;

    // ドロップゾーンの表示切替
    if (count > 0) {
        elements.dropZone.classList.add('hidden');
    } else {
        elements.dropZone.classList.remove('hidden');
    }

    // グリッドクラスの更新
    elements.imageGrid.className = 'image-grid';
    if (count > 0) {
        elements.imageGrid.classList.add(`grid-${count}`);
    }

    // グリッドアイテムの生成
    elements.imageGrid.innerHTML = '';

    // 選択インデックスの範囲チェック
    if (state.selectedIndex >= count) {
        state.selectedIndex = Math.max(0, count - 1);
    }

    state.images.forEach((image, index) => {
        const item = document.createElement('div');
        item.className = 'grid-item';
        item.draggable = true;
        item.dataset.index = index;
        if (index === state.selectedIndex) {
            item.classList.add('selected');
        }
        item.innerHTML = `
            <img src="${image.src}" alt="${image.name}">
            <span class="image-number">${index + 1}</span>
            <span class="image-filename">${image.name}</span>
            <button class="remove-btn" data-index="${index}">&times;</button>
        `;

        // 画像クリックで選択＆単一表示
        item.querySelector('img').addEventListener('click', () => {
            state.selectedIndex = index;
            showSingleView(index);
        });

        // 削除ボタン
        item.querySelector('.remove-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            removeImage(index);
        });

        // ドラッグイベント
        item.addEventListener('dragstart', handleImageDragStart);
        item.addEventListener('dragenter', handleImageDragEnter);
        item.addEventListener('dragover', handleImageDragOver);
        item.addEventListener('drop', handleImageDrop);
        item.addEventListener('dragend', handleImageDragEnd);

        elements.imageGrid.appendChild(item);
    });
}

function removeImage(index) {
    state.images.splice(index, 1);
    renderGrid();
}

function clearAllImages() {
    state.images = [];
    renderGrid();
}

function showSingleView(index) {
    if (state.images.length === 0) return;

    state.currentIndex = index;
    elements.singleView.classList.remove('hidden');
    updateSingleView();
    renderThumbnails();
}

function showGridView() {
    elements.singleView.classList.add('hidden');
    // 単一表示で見ていた画像を選択状態にする
    state.selectedIndex = state.currentIndex;
    updateGridSelection();
}

function updateSingleView() {
    const image = state.images[state.currentIndex];
    elements.singleImage.src = image.src;
    elements.singleImageFilename.textContent = image.name;
    elements.imageCounter.textContent = `${state.currentIndex + 1} / ${state.images.length}`;

    // ナビゲーションボタンの状態更新
    elements.prevBtn.disabled = state.currentIndex === 0;
    elements.nextBtn.disabled = state.currentIndex === state.images.length - 1;

    // サムネイルのアクティブ状態更新
    updateThumbnailActive();
}

function renderThumbnails() {
    elements.thumbnailStrip.innerHTML = '';

    state.images.forEach((image, index) => {
        const thumb = document.createElement('div');
        thumb.className = 'thumb';
        if (index === state.currentIndex) {
            thumb.classList.add('active');
        }
        thumb.innerHTML = `<img src="${image.src}" alt="${image.name}">`;
        thumb.addEventListener('click', () => {
            state.currentIndex = index;
            updateSingleView();
        });
        elements.thumbnailStrip.appendChild(thumb);
    });
}

function updateThumbnailActive() {
    const thumbs = elements.thumbnailStrip.querySelectorAll('.thumb');
    thumbs.forEach((thumb, index) => {
        thumb.classList.toggle('active', index === state.currentIndex);
    });
}

function showPrevImage() {
    if (state.currentIndex > 0) {
        state.currentIndex--;
        updateSingleView();
    }
}

function showNextImage() {
    if (state.currentIndex < state.images.length - 1) {
        state.currentIndex++;
        updateSingleView();
    }
}

function handleKeyDown(e) {
    // 単一表示モードでのキーボード操作
    if (!elements.singleView.classList.contains('hidden')) {
        switch (e.key) {
            case 'ArrowLeft':
                showPrevImage();
                break;
            case 'ArrowRight':
                showNextImage();
                break;
            case 'Escape':
                showGridView();
                break;
        }
    } else {
        // グリッド表示モードでのキーボード操作
        if (state.images.length === 0) return;

        const cols = getGridColumns();

        switch (e.key) {
            case 'ArrowLeft':
                e.preventDefault();
                if (state.selectedIndex > 0) {
                    state.selectedIndex--;
                    updateGridSelection();
                }
                break;
            case 'ArrowRight':
                e.preventDefault();
                if (state.selectedIndex < state.images.length - 1) {
                    state.selectedIndex++;
                    updateGridSelection();
                }
                break;
            case 'ArrowUp':
                e.preventDefault();
                if (state.selectedIndex - cols >= 0) {
                    state.selectedIndex -= cols;
                    updateGridSelection();
                }
                break;
            case 'ArrowDown':
                e.preventDefault();
                if (state.selectedIndex + cols < state.images.length) {
                    state.selectedIndex += cols;
                    updateGridSelection();
                }
                break;
            case 'Enter':
                e.preventDefault();
                showSingleView(state.selectedIndex);
                break;
        }
    }
}

// グリッドの列数を取得
function getGridColumns() {
    const count = state.images.length;
    if (count <= 1) return 1;
    if (count === 2) return 2;
    if (count === 3) return 3;
    if (count === 4) return 2;
    if (count <= 6) return 3;
    if (count <= 8) return 4;
    return 5;
}

// グリッドの選択状態を更新
function updateGridSelection() {
    const items = elements.imageGrid.querySelectorAll('.grid-item');
    items.forEach((item, index) => {
        item.classList.toggle('selected', index === state.selectedIndex);
    });
}

// 画像のドラッグ＆ドロップハンドラ
function handleImageDragStart(e) {
    state.draggedIndex = parseInt(e.currentTarget.dataset.index);
    e.currentTarget.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function handleImageDragEnter(e) {
    e.preventDefault();
    const targetIndex = parseInt(e.currentTarget.dataset.index);
    if (targetIndex !== state.draggedIndex) {
        e.currentTarget.classList.add('drag-over');
    }
}

function handleImageDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleImageDrop(e) {
    e.preventDefault();
    e.stopPropagation();

    const targetIndex = parseInt(e.currentTarget.dataset.index);

    if (state.draggedIndex !== null && state.draggedIndex !== targetIndex) {
        // 配列の要素を入れ替え
        const draggedImage = state.images[state.draggedIndex];
        state.images.splice(state.draggedIndex, 1);
        state.images.splice(targetIndex, 0, draggedImage);

        // 選択インデックスの調整
        if (state.selectedIndex === state.draggedIndex) {
            state.selectedIndex = targetIndex;
        } else if (state.draggedIndex < state.selectedIndex && targetIndex >= state.selectedIndex) {
            state.selectedIndex--;
        } else if (state.draggedIndex > state.selectedIndex && targetIndex <= state.selectedIndex) {
            state.selectedIndex++;
        }

        renderGrid();
    }
}

function handleImageDragEnd(e) {
    e.currentTarget.classList.remove('dragging');
    // すべての drag-over クラスを削除
    document.querySelectorAll('.grid-item').forEach(item => {
        item.classList.remove('drag-over');
    });
    state.draggedIndex = null;
}
