export const generateRandomBetween = (min, max, exclude) => {
    let num = Math.floor(Math.random() * (max - min)) + min;
    if (num === exclude) {
        num = generateRandomBetween(min, max, exclude);
    }
    return num;
}