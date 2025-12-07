/**
 * Favicon Generator 設定値
 *
 * アプリケーション全体で使用する定数を定義
 */

/**
 * 生成するファビコンのサイズ設定
 * @type {Array<{size: number, label: string}>}
 */
export const FAVICON_SIZES = [
    { size: 16, label: '16×16 (Classic)' },
    { size: 32, label: '32×32 (Modern)' },
    { size: 48, label: '48×48 (Windows)' },
    { size: 64, label: '64×64 (High-DPI)' }
];

/**
 * BMP形式の設定値
 */
export const BMP_CONFIG = {
    /** BMP DIBヘッダーサイズ（BITMAPINFOHEADER） */
    HEADER_SIZE: 40,
    /** 色深度（32ビット RGBA） */
    BIT_DEPTH: 32,
    /** カラープレーン数 */
    COLOR_PLANES: 1,
    /** 1行あたりのバイト境界 */
    STRIDE_ALIGNMENT: 32
};

/**
 * ICO形式の設定値
 */
export const ICO_CONFIG = {
    /** ICOヘッダーサイズ */
    HEADER_SIZE: 6,
    /** ICOディレクトリエントリサイズ */
    DIR_ENTRY_SIZE: 16,
    /** ICOファイルタイプ（1 = icon） */
    FILE_TYPE: 1,
    /** リザーブ領域（常に0） */
    RESERVED: 0
};

/**
 * UIメッセージ
 */
export const MESSAGES = {
    ERROR_INVALID_FILE: '画像ファイルを選択してください',
    ERROR_LOAD_IMAGE: '画像の読み込みに失敗しました',
    ERROR_LOAD_FILE: 'ファイルの読み込みに失敗しました',
    ERROR_ICO_GENERATION: 'ICO生成に失敗しました: ',
    GENERATING: '生成中...',
    DOWNLOAD_TEXT: 'ダウンロード (favicon.ico)'
};

/**
 * ファイル設定
 */
export const FILE_CONFIG = {
    /** ダウンロード時のファイル名 */
    OUTPUT_FILENAME: 'favicon.ico',
    /** 許可する画像ファイルMIMEタイプのプレフィックス */
    ACCEPTED_IMAGE_TYPE: 'image/'
};
