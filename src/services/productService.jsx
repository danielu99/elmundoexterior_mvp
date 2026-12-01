import api from "./api";

const API_URL = "/products";

export const getProducts = async ({ signal } = {}) => {

    const response = await api.get(
        API_URL,
        { signal }
    );

    return response.data;
};

export const createProduct = async (product) => {

    const response = await api.post(
        API_URL,
        product
    );

    return response.data;
};