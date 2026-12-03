"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateFine = calculateFine;
const MS_PER_DAY = 1000 * 60 * 60 * 24;
function calculateFine(dueDate, returnDate, ratePerDay = 1.5) {
    const diffMs = returnDate.getTime() - dueDate.getTime();
    if (diffMs <= 0)
        return 0;
    const overdueDays = Math.ceil(diffMs / MS_PER_DAY);
    return Number((overdueDays * ratePerDay).toFixed(2));
}
//# sourceMappingURL=fine-calculator.js.map