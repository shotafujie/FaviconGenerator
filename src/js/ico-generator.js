/**
 * ICOファイル生成モジュール
 *
 * 複数サイズの画像データからICO形式のバイナリデータを生成する
 */

import { BMP_CONFIG, ICO_CONFIG } from './constants.js';

/**
 * ICOファイルのバイナリバッファを生成
 *
 * @param {Array<{size: number, pixels: Uint8ClampedArray}>} icoData - 各サイズの画像データ配列
 * @returns {Uint8Array} ICO形式のバイナリデータ
 *
 * ICO形式の構造:
 * - ICOヘッダー (6バイト)
 * - 画像ディレクトリエントリ配列 (各16バイト)
 * - 各画像のBMPデータ
 */
export function createICOBuffer(icoData) {
    // 各画像データをBMP形式に変換
    const images = icoData.map(data => createBMPFromPixels(data.size, data.pixels));

    // ヘッダーとディレクトリエントリの合計サイズを計算
    const totalHeaderSize = ICO_CONFIG.HEADER_SIZE + (images.length * ICO_CONFIG.DIR_ENTRY_SIZE);

    // 各画像のディレクトリエントリを作成
    let dataOffset = totalHeaderSize;
    const dirEntries = images.map((img, idx) => {
        const entry = createDirectoryEntry(icoData[idx].size, img.byteLength, dataOffset);
        dataOffset += img.byteLength;
        return entry;
    });

    // ICOヘッダーを作成
    const header = createICOHeader(images.length);

    // 全体のバッファを構築
    const totalSize = totalHeaderSize + images.reduce((sum, img) => sum + img.byteLength, 0);
    const buffer = new Uint8Array(totalSize);

    // ヘッダーとディレクトリエントリを書き込み
    buffer.set(header, 0);
    let offset = ICO_CONFIG.HEADER_SIZE;
    for (const entry of dirEntries) {
        buffer.set(entry, offset);
        offset += ICO_CONFIG.DIR_ENTRY_SIZE;
    }

    // 各画像データを書き込み
    offset = totalHeaderSize;
    for (const img of images) {
        buffer.set(img, offset);
        offset += img.byteLength;
    }

    return buffer;
}

/**
 * ICOヘッダーを作成
 *
 * @param {number} imageCount - 含まれる画像の数
 * @returns {Uint8Array} ICOヘッダー (6バイト)
 *
 * 構造:
 * - [0-1] Reserved (常に0)
 * - [2-3] Type (1 = ICO)
 * - [4-5] Image count
 */
function createICOHeader(imageCount) {
    const header = new Uint8Array(ICO_CONFIG.HEADER_SIZE);
    header[0] = ICO_CONFIG.RESERVED;
    header[1] = ICO_CONFIG.RESERVED;
    header[2] = ICO_CONFIG.FILE_TYPE;
    header[3] = 0;
    header[4] = imageCount & 0xFF;
    header[5] = (imageCount >> 8) & 0xFF;
    return header;
}

/**
 * ICOディレクトリエントリを作成
 *
 * @param {number} size - 画像サイズ (幅・高さ)
 * @param {number} imageSize - 画像データのバイトサイズ
 * @param {number} dataOffset - ファイル内での画像データの開始位置
 * @returns {Uint8Array} ディレクトリエントリ (16バイト)
 *
 * 構造:
 * - [0] Width (0 = 256px)
 * - [1] Height (0 = 256px)
 * - [2] Color palette count (0 = no palette)
 * - [3] Reserved (0)
 * - [4-5] Color planes (1)
 * - [6-7] Bits per pixel (32)
 * - [8-11] Image data size
 * - [12-15] Image data offset
 */
function createDirectoryEntry(size, imageSize, dataOffset) {
    const entry = new Uint8Array(ICO_CONFIG.DIR_ENTRY_SIZE);

    // サイズ情報 (256の場合は0として格納)
    entry[0] = size === 256 ? 0 : size;
    entry[1] = size === 256 ? 0 : size;
    entry[2] = 0; // パレット数 (True Colorの場合は0)
    entry[3] = ICO_CONFIG.RESERVED;

    // カラープレーンとビット深度
    entry[4] = BMP_CONFIG.COLOR_PLANES & 0xFF;
    entry[5] = (BMP_CONFIG.COLOR_PLANES >> 8) & 0xFF;
    entry[6] = BMP_CONFIG.BIT_DEPTH & 0xFF;
    entry[7] = (BMP_CONFIG.BIT_DEPTH >> 8) & 0xFF;

    // 画像データサイズ (Little Endian 32ビット)
    entry[8] = imageSize & 0xFF;
    entry[9] = (imageSize >> 8) & 0xFF;
    entry[10] = (imageSize >> 16) & 0xFF;
    entry[11] = (imageSize >> 24) & 0xFF;

    // データオフセット (Little Endian 32ビット)
    entry[12] = dataOffset & 0xFF;
    entry[13] = (dataOffset >> 8) & 0xFF;
    entry[14] = (dataOffset >> 16) & 0xFF;
    entry[15] = (dataOffset >> 24) & 0xFF;

    return entry;
}

/**
 * ピクセルデータからBMP形式のバイナリデータを生成
 *
 * @param {number} size - 画像サイズ (幅・高さ)
 * @param {Uint8ClampedArray} pixels - RGBA形式のピクセルデータ
 * @returns {Uint8Array} BMP形式のバイナリデータ
 *
 * ICO内のBMP形式は特殊で、ファイルヘッダー（14バイト）を含まず
 * DIBヘッダーとピクセルデータのみを含む。
 * 高さは通常の2倍で格納され、下半分がANDマスク（透明度マスク）を表すが、
 * 32ビットRGBAの場合はアルファチャンネルを使用するため実質不要。
 */
function createBMPFromPixels(size, pixels) {
    // ストライド（1行のバイト数）を計算 - 4バイト境界にアライン
    const stride = Math.ceil((size * BMP_CONFIG.BIT_DEPTH) / BMP_CONFIG.STRIDE_ALIGNMENT) * 4;
    const pixelDataSize = stride * size;
    const bmpSize = BMP_CONFIG.HEADER_SIZE + pixelDataSize;

    const bmp = new Uint8Array(bmpSize);
    const view = new DataView(bmp.buffer);

    // DIBヘッダー (BITMAPINFOHEADER) を書き込み
    view.setUint32(0, BMP_CONFIG.HEADER_SIZE, true); // ヘッダーサイズ
    view.setInt32(4, size, true); // 幅
    view.setInt32(8, size * 2, true); // 高さ（ICO形式では2倍）
    view.setUint16(12, BMP_CONFIG.COLOR_PLANES, true); // カラープレーン
    view.setUint16(14, BMP_CONFIG.BIT_DEPTH, true); // ビット深度
    view.setUint32(16, 0, true); // 圧縮方式 (BI_RGB = 0)
    view.setUint32(20, pixelDataSize, true); // 画像データサイズ

    // ピクセルデータを書き込み (BMPは下から上へ格納、RGBAからBGRAに変換)
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            // ソース画像は上から下（通常の順序）
            const srcIdx = ((size - 1 - y) * size + x) * 4;
            // BMPは下から上なので y をそのまま使用
            const bytePos = BMP_CONFIG.HEADER_SIZE + (y * stride) + (x * 4);

            if (bytePos + 3 >= bmpSize) continue; // 境界チェック

            // RGBAからBGRAに変換
            bmp[bytePos] = pixels[srcIdx + 2];     // B
            bmp[bytePos + 1] = pixels[srcIdx + 1]; // G
            bmp[bytePos + 2] = pixels[srcIdx];     // R
            bmp[bytePos + 3] = pixels[srcIdx + 3]; // A
        }
    }

    return bmp;
}
