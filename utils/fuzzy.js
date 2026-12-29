const CYRILLIC = {
    а: "a", б: "b", в: "v", г: "g", ґ: "g", д: "d", е: "e", є: "e", ж: "zh", з: "z",
    и: "i", і: "i", ї: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p",
    р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "k", ч: "c", ш: "s", щ: "s",
    ь: "", ъ: "", ы: "i", э: "e", ю: "u", я: "a", "’": "", "'": "",
};

const LATIN_RULES = [
    [/dzh/g, "j"],
    [/zh/g, "j"],
    [/sh/g, "s"],
    [/ch/g, "c"],
    [/ph/g, "f"],
    [/ck/g, "k"],
    [/c/g, "k"],
    [/q/g, "k"],
    [/x/g, "ks"],
    [/w/g, "v"],
    [/y/g, "i"],
];

function phoneticKey(text) {
    let key = "";
    for (const symbol of String(text).toLowerCase()) {
        key += symbol in CYRILLIC ? CYRILLIC[symbol] : symbol;
    }
    for (const [pattern, replacement] of LATIN_RULES) {
        key = key.replace(pattern, replacement);
    }
    return key.replace(/[^a-z0-9]/g, "").replace(/(.)\1+/g, "$1");
}

function allowedMistakes(length) {
    if (length <= 3) {
        return 0;
    }
    return length <= 6 ? 1 : 2;
}

function fuzzyContains(text, query) {
    const source = phoneticKey(text);
    const pattern = phoneticKey(query);
    if (pattern === "") {
        return false;
    }
    let previous = new Array(source.length + 1).fill(0);
    for (let i = 1; i <= pattern.length; i++) {
        const current = [i];
        for (let j = 1; j <= source.length; j++) {
            const cost = pattern[i - 1] === source[j - 1] ? 0 : 1;
            current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
        }
        previous = current;
    }
    return Math.min(...previous) <= allowedMistakes(pattern.length);
}

module.exports = { phoneticKey, fuzzyContains };
