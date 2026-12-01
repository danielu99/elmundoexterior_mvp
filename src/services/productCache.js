const CACHE_PREFIX = "eme:products:v1:";

const getCacheKey = (username) =>
    `${CACHE_PREFIX}${username}`;

export const readProductCache = (username) => {

    if (!username) {
        return undefined;
    }

    try {

        const cached = localStorage.getItem(
            getCacheKey(username)
        );

        if (!cached) {
            return undefined;
        }

        const parsed = JSON.parse(cached);

        if (
            !Array.isArray(parsed.products) ||
            !Number.isFinite(parsed.updatedAt)
        ) {
            return undefined;
        }

        return parsed;

    } catch {

        return undefined;
    }
};

export const saveProductCache = (
    username,
    products
) => {

    if (
        !username ||
        !Array.isArray(products)
    ) {
        return;
    }

    try {

        localStorage.setItem(
            getCacheKey(username),
            JSON.stringify({
                products,
                updatedAt: Date.now()
            })
        );

    } catch (error) {

        console.warn(
            "No fue posible persistir el inventario",
            error
        );
    }
};

export const clearProductCache = () => {

    Object.keys(localStorage)
        .filter(key =>
            key.startsWith(CACHE_PREFIX)
        )
        .forEach(key =>
            localStorage.removeItem(key)
        );
};