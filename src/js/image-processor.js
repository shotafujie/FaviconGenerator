/**
 * 画像処理モジュール
 *
 * ファビコン生成のための画像リサイズ・描画処理を提供
 */

import { FAVICON_SIZES } from './constants.js';
import { createICOBuffer } from './ico-generator.js';

/**
 * ソース画像を保持するクラス
 * ファビコン生成に必要な画像処理機能を提供
 */
export class ImageProcessor {
    /**
     * @param {HTMLImageElement} sourceImage - ソース画像
     */
    constructor(sourceImage) {
        this.sourceImage = sourceImage;
    }

    /**
     * 指定サイズのキャンバスにファビコンを描画
     *
     * @param {HTMLCanvasElement} canvas - 描画先キャンバス
     * @param {number} size - ファビコンサイズ
     *
     * アスペクト比を保持したまま、キャンバスにフィットするように画像を拡大・縮小する。
     * 余白は透明のまま（中央配置）。
     */
    drawFaviconToCanvas(canvas, size) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, size, size);

        const imgWidth = this.sourceImage.width;
        const imgHeight = this.sourceImage.height;

        // アスペクト比を保持してキャンバスにフィットするスケールを計算
        // Math.maxを使用してカバー（cover）モードで拡大
        const scale = Math.max(size / imgWidth, size / imgHeight);

        const scaledWidth = imgWidth * scale;
        const scaledHeight = imgHeight * scale;

        // 中央配置のためのオフセットを計算
        const x = (size - scaledWidth) / 2;
        const y = (size - scaledHeight) / 2;

        ctx.drawImage(this.sourceImage, x, y, scaledWidth, scaledHeight);
    }

    /**
     * プレビュー用のCanvasを生成
     *
     * @returns {Array<{canvas: HTMLCanvasElement, size: number, label: string}>}
     */
    generatePreviewCanvases() {
        return FAVICON_SIZES.map((config) => {
            const canvas = document.createElement('canvas');
            canvas.className = 'preview-canvas';
            canvas.width = config.size;
            canvas.height = config.size;

            this.drawFaviconToCanvas(canvas, config.size);

            return {
                canvas,
                size: config.size,
                label: config.label
            };
        });
    }

    /**
     * ICOファイル用のピクセルデータを生成
     *
     * @returns {Promise<Array<{size: number, pixels: Uint8ClampedArray}>>}
     */
    async generateICOData() {
        const icoData = [];

        for (const config of FAVICON_SIZES) {
            const canvas = document.createElement('canvas');
            canvas.width = config.size;
            canvas.height = config.size;

            this.drawFaviconToCanvas(canvas, config.size);

            const imageData = canvas.getContext('2d').getImageData(0, 0, config.size, config.size);
            icoData.push({
                size: config.size,
                pixels: imageData.data
            });
        }

        return icoData;
    }

    /**
     * ICOファイルを生成してダウンロード用のBlobを作成
     *
     * @returns {Promise<Blob>} ICOファイルのBlob
     */
    async generateICOBlob() {
        const icoData = await this.generateICOData();
        const icoBuffer = createICOBuffer(icoData);
        return new Blob([icoBuffer], { type: 'image/x-icon' });
    }
}

/**
 * ファイルから画像を読み込む
 *
 * @param {File} file - 画像ファイル
 * @returns {Promise<HTMLImageElement>} 読み込まれた画像
 * @throws {Error} 画像の読み込みに失敗した場合
 */
export function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
        if (!file.type.startsWith('image/')) {
            reject(new Error('Invalid file type'));
            return;
        }

        const reader = new FileReader();

        reader.onload = (e) => {
            const img = new Image();

            img.onload = () => {
                resolve(img);
            };

            img.onerror = () => {
                reject(new Error('Failed to load image'));
            };

            img.src = e.target.result;
        };

        reader.onerror = () => {
            reject(new Error('Failed to read file'));
        };

        reader.readAsDataURL(file);
    });
}
