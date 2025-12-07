/**
 * Favicon Generator メインアプリケーション
 *
 * UIイベント制御とアプリケーションフローを管理
 */

import { ImageProcessor, loadImageFromFile } from './image-processor.js';
import { MESSAGES, FILE_CONFIG } from './constants.js';

/**
 * アプリケーションのメインコントローラー
 */
class FaviconGeneratorApp {
    constructor() {
        // DOM要素の取得
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.previewSection = document.getElementById('previewSection');
        this.previewGrid = document.getElementById('previewGrid');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.errorDiv = document.getElementById('error');
        this.downloadText = document.getElementById('downloadText');

        // 状態管理
        this.imageProcessor = null;

        // イベントリスナーの設定
        this.setupEventListeners();
    }

    /**
     * イベントリスナーを設定
     */
    setupEventListeners() {
        // アップロードエリアのクリック
        this.uploadArea.addEventListener('click', () => this.fileInput.click());

        // ドラッグ&ドロップ
        this.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadArea.addEventListener('dragleave', () => this.handleDragLeave());
        this.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));

        // ファイル選択
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

        // ダウンロードボタン
        this.downloadBtn.addEventListener('click', () => this.handleDownload());

        // リセットボタン
        this.resetBtn.addEventListener('click', () => this.handleReset());
    }

    /**
     * ドラッグオーバーイベントを処理
     */
    handleDragOver(e) {
        e.preventDefault();
        this.uploadArea.classList.add('drag-over');
    }

    /**
     * ドラッグリーブイベントを処理
     */
    handleDragLeave() {
        this.uploadArea.classList.remove('drag-over');
    }

    /**
     * ドロップイベントを処理
     */
    handleDrop(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('drag-over');

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.processFile(files[0]);
        }
    }

    /**
     * ファイル選択イベントを処理
     */
    handleFileSelect(e) {
        if (e.target.files.length > 0) {
            this.processFile(e.target.files[0]);
        }
    }

    /**
     * ファイルを処理して画像を読み込む
     *
     * @param {File} file - 選択された画像ファイル
     */
    async processFile(file) {
        this.hideError();

        try {
            const image = await loadImageFromFile(file);
            this.imageProcessor = new ImageProcessor(image);
            this.displayPreviews();
        } catch (error) {
            if (error.message === 'Invalid file type') {
                this.showError(MESSAGES.ERROR_INVALID_FILE);
            } else if (error.message === 'Failed to load image') {
                this.showError(MESSAGES.ERROR_LOAD_IMAGE);
            } else {
                this.showError(MESSAGES.ERROR_LOAD_FILE);
            }
        }
    }

    /**
     * プレビューを表示
     */
    displayPreviews() {
        // プレビューグリッドをクリア
        this.previewGrid.innerHTML = '';

        // プレビューキャンバスを生成
        const previews = this.imageProcessor.generatePreviewCanvases();

        // プレビューアイテムを作成してグリッドに追加
        previews.forEach(({ canvas, size, label }) => {
            const item = this.createPreviewItem(canvas, size, label);
            this.previewGrid.appendChild(item);
        });

        // プレビューセクションを表示
        this.previewSection.classList.remove('hidden');
    }

    /**
     * プレビューアイテム要素を作成
     *
     * @param {HTMLCanvasElement} canvas - プレビューキャンバス
     * @param {number} size - ファビコンサイズ
     * @param {string} label - ラベル
     * @returns {HTMLDivElement} プレビューアイテム要素
     */
    createPreviewItem(canvas, size, label) {
        const item = document.createElement('div');
        item.className = 'preview-item';

        const sizeText = document.createElement('div');
        sizeText.className = 'preview-size';
        sizeText.textContent = `${size}×${size}px`;

        const labelText = document.createElement('div');
        labelText.className = 'preview-label';
        labelText.textContent = label;

        item.appendChild(canvas);
        item.appendChild(sizeText);
        item.appendChild(labelText);

        return item;
    }

    /**
     * ダウンロードボタンのクリックを処理
     */
    async handleDownload() {
        if (!this.imageProcessor) return;

        // ボタンを無効化してローディング表示
        this.downloadBtn.disabled = true;
        const originalText = this.downloadText.textContent;
        this.downloadText.innerHTML = '<span class="loading"></span>' + MESSAGES.GENERATING;

        try {
            // ICOファイルを生成
            const blob = await this.imageProcessor.generateICOBlob();

            // ダウンロードを実行
            this.downloadBlob(blob, FILE_CONFIG.OUTPUT_FILENAME);

            // ボタンを元に戻す
            this.downloadText.textContent = originalText;
            this.downloadBtn.disabled = false;
        } catch (error) {
            this.showError(MESSAGES.ERROR_ICO_GENERATION + error.message);
            this.downloadText.textContent = originalText;
            this.downloadBtn.disabled = false;
        }
    }

    /**
     * Blobをダウンロード
     *
     * @param {Blob} blob - ダウンロードするBlob
     * @param {string} filename - ファイル名
     */
    downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * リセットボタンのクリックを処理
     */
    handleReset() {
        this.fileInput.value = '';
        this.imageProcessor = null;
        this.previewSection.classList.add('hidden');
        this.previewGrid.innerHTML = '';
        this.hideError();
    }

    /**
     * エラーメッセージを表示
     *
     * @param {string} message - エラーメッセージ
     */
    showError(message) {
        this.errorDiv.textContent = message;
        this.errorDiv.classList.remove('hidden');
    }

    /**
     * エラーメッセージを非表示
     */
    hideError() {
        this.errorDiv.classList.add('hidden');
    }
}

// アプリケーションの初期化
document.addEventListener('DOMContentLoaded', () => {
    new FaviconGeneratorApp();
});
