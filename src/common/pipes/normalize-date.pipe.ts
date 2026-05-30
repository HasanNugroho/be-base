import { Transform } from 'class-transformer';

export function NormalizeDate() {
    return Transform(({ value }) => {
        if (value === null || value === undefined) return value;

        if (typeof value === 'number') {
            return new Date(value).toISOString();
        }

        if (typeof value === 'string') {
            const asNumber = Number(value);
            if (!isNaN(asNumber) && /^\d+$/.test(value)) {
                return new Date(asNumber).toISOString();
            }
            return value;
        }

        return value;
    });
}