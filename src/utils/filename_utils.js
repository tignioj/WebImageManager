/**
 * 检查并规范化文件名
 * @param {string} fileName - 原始文件名
 * @param {Object} options - 配置选项
 * @returns {Object} - 返回检查结果和规范化后的名称
 */
export function normalizeFileName(fileName, options = {}) {
    const defaultOptions = {
        maxLength: 255,           // 最大长度限制
        replaceSpaces: true,      // 是否替换空格
        spaceReplacement: '_',    // 空格替换字符
        removeSpecialChars: true, // 是否移除特殊字符
        allowSpecialChars: ['.', '-', '_'], // 允许的特殊字符
        lowercase: false,         // 是否转为小写
        trim: true,              // 是否去除首尾空格
        defaultName: 'file',     // 默认文件名
        keepExtension: true      // 是否保留文件扩展名
    };

    const config = { ...defaultOptions, ...options };
    let normalized = fileName;
    let issues = [];

    // 1. 检查是否为空
    if (!normalized || normalized.trim() === '') {
        return {
            original: fileName,
            normalized: config.defaultName,
            isValid: false,
            issues: ['文件名为空']
        };
    }

    // 2. 去除首尾空格
    if (config.trim) {
        const beforeTrim = normalized;
        normalized = normalized.trim();
        if (beforeTrim !== normalized) {
            issues.push('文件名包含首尾空格');
        }
    }

    // 3. 处理文件名和扩展名
    let nameWithoutExt = normalized;
    let extension = '';
    let hasExtension = false;

    if (config.keepExtension) {
        const lastDotIndex = normalized.lastIndexOf('.');
        if (lastDotIndex > 0 && lastDotIndex < normalized.length - 1) {
            nameWithoutExt = normalized.substring(0, lastDotIndex);
            extension = normalized.substring(lastDotIndex);
            hasExtension = true;
        }
    }

    // 4. 检查长度
    const maxNameLength = config.maxLength - extension.length;
    if (nameWithoutExt.length > maxNameLength) {
        issues.push(`文件名过长（${nameWithoutExt.length} > ${maxNameLength}字符）`);
        nameWithoutExt = nameWithoutExt.substring(0, maxNameLength);
    }

    // 5. 替换空格
    if (config.replaceSpaces) {
        const spaceRegex = /\s+/g;
        if (spaceRegex.test(nameWithoutExt)) {
            issues.push('文件名包含空格');
            nameWithoutExt = nameWithoutExt.replace(spaceRegex, config.spaceReplacement);
        }
    }

    // 6. 移除特殊字符
    if (config.removeSpecialChars) {
        // 构建允许的字符正则表达式
        const allowedChars = config.allowSpecialChars.map(char => {
            // 转义正则特殊字符
            return char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }).join('');

        // 允许：字母、数字、允许的特殊字符
        const regex = new RegExp(`[^a-zA-Z0-9${allowedChars}]`, 'g');
        const original = nameWithoutExt;
        nameWithoutExt = nameWithoutExt.replace(regex, '');

        if (original !== nameWithoutExt) {
            issues.push('文件名包含非法字符');
        }
    }

    // 7. 转为小写
    if (config.lowercase) {
        nameWithoutExt = nameWithoutExt.toLowerCase();
    }

    // 8. 检查文件名是否为空
    if (nameWithoutExt === '') {
        issues.push('文件名仅包含非法字符');
        nameWithoutExt = config.defaultName;
    }

    // 9. 防止以点开头（某些系统不允许）
    if (nameWithoutExt.startsWith('.')) {
        issues.push('文件名以点开头');
        nameWithoutExt = nameWithoutExt.substring(1);
        if (nameWithoutExt === '') {
            nameWithoutExt = config.defaultName;
        }
    }

    // 10. 防止连续的点
    nameWithoutExt = nameWithoutExt.replace(/\.{2,}/g, '.');

    // 重新组合文件名
    const finalName = hasExtension ? nameWithoutExt + extension : nameWithoutExt;

    return {
        original: fileName,
        normalized: finalName,
        isValid: issues.length === 0,
        issues: issues
    };
}