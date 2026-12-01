import { useQuery } from "@tanstack/react-query";

import { getProducts } from "../services/productService";

import {
    readProductCache,
    saveProductCache
} from "../services/productCache";

export const useProducts = () => {

    const username =
        localStorage.getItem("username");

    const role =
        localStorage.getItem("role");

    const token =
        localStorage.getItem("authToken");

    const enabled =
        Boolean(username && token) &&
        role === "ADMIN";

    const cached = enabled
        ? readProductCache(username)
        : undefined;

    return useQuery({

        queryKey: ["products", username],

        enabled,

        queryFn: async ({ signal }) => {

            const products =
                await getProducts({ signal });

            if (
                !signal.aborted &&
                localStorage.getItem("authToken") === token &&
                localStorage.getItem("username") === username &&
                localStorage.getItem("role") === "ADMIN"
            ) {

                saveProductCache(
                    username,
                    products
                );
            }

            return products;
        },

        initialData: cached?.products,

        initialDataUpdatedAt:
            cached?.updatedAt
    });
};