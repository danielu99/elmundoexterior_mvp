import { useState } from "react";

import {
    Alert,
    TextField,
    Button,
    Paper,
    Stack,
    Typography,
    Checkbox,
    FormControlLabel
} from "@mui/material";

import { createProduct } from "../services/productService";
import BarcodeScanner from "./BarcodeScanner";

function ProductForm({ onProductCreated, initialBarcode = "", products = [] }) {

    const [form, setForm] = useState({
        nombre: "",
        codigoBarras: initialBarcode,
        cantidadInicial: "",
        costoUnitario: "",
        margenDeseado: "",
        precioFinal: "",
        compraFacturada: false
    });

    const [scannerOpen, setScannerOpen] =
        useState(false);

    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const handleChange = (event) => {

        setForm({
            ...form,
            [event.target.name]: event.target.value
        });
    };

    const costoCapturado =
        Number(form.costoUnitario) || 0;

    const margen =
        Number(form.margenDeseado) || 0;

    const costoReal =
        form.compraFacturada
            ? costoCapturado / 1.16
            : costoCapturado;

    const precioSugerido =
        costoReal > 0 && margen < 100
            ? (costoReal / (1 - margen / 100)) * 1.16
            : 0;

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (saving) return;
        setErrorMessage("");
        const barcode = form.codigoBarras.trim();
        if (barcode && products.some(p => p.codigoBarras === barcode)) {
            setErrorMessage("Este código ya pertenece a un producto registrado.");
            return;
        }
        setSaving(true);
        let created;
        try {

            created = await createProduct({
                nombre: form.nombre,
                codigoBarras:
                    form.codigoBarras.trim() || null,
                cantidadInicial:
                    Number(form.cantidadInicial),
                costoUnitario:
                    Number(form.costoUnitario),
                margenDeseado:
                    Number(form.margenDeseado),
                precioFinal:
                    Number(form.precioFinal),
                compraFacturada:
                    form.compraFacturada
            });

            setForm({
                nombre: "",
                codigoBarras: "",
                cantidadInicial: "",
                costoUnitario: "",
                margenDeseado: "",
                precioFinal: "",
                compraFacturada: false
            });

        } catch (error) {
            console.error(error);
            setErrorMessage("No se pudo confirmar el registro. Sincroniza el catálogo antes de volver a intentar.");
            return;
        } finally {
            setSaving(false);
        }
        onProductCreated(created);
    };

    return (

        <Paper sx={{ p: 3, mb: 3 }}>

            <Typography
                variant="h6"
                gutterBottom>

                Nuevo Producto

            </Typography>

            <form onSubmit={handleSubmit}>

                <Stack spacing={2}>
                    {errorMessage && <Alert severity="error">{errorMessage}</Alert>}

                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        El SKU se generará automáticamente al guardar.
                    </Typography>

                    <TextField
                        label="Nombre"
                        name="nombre"
                        value={form.nombre}
                        onChange={handleChange}
                        required
                    />
                    <Stack
                        direction={{
                            xs: "column",
                            sm: "row"
                        }}
                        spacing={1}>
                        <TextField
                            label="Código de barras"
                            name="codigoBarras"
                            value={form.codigoBarras}
                            onChange={handleChange}
                            placeholder="Escanea o captura el código"
                            inputProps={{
                                inputMode: "numeric"
                            }}
                            helperText={
                                "Opcional. Puedes capturarlo manualmente o escanearlo."
                            }
                            fullWidth
                        />
                        <Button
                            variant="outlined"
                            onClick={() =>
                                setScannerOpen(true)
                            }
                            sx={{
                                whiteSpace: "nowrap",
                                alignSelf: {
                                    xs: "stretch",
                                    sm: "flex-start"
                                },
                                minHeight: 56
                            }}
                        >
                            📷 Escanear
                        </Button>
                    </Stack>

                    <TextField
                        label="Cantidad Inicial"
                        name="cantidadInicial"
                        type="number"
                        value={form.cantidadInicial}
                        onChange={handleChange}
                        required
                    />

                    <TextField
                        label="Costo Unitario"
                        name="costoUnitario"
                        type="number"
                        value={form.costoUnitario}
                        onChange={handleChange}
                        required
                    />

                    <TextField
                        label="Margen Deseado (%)"
                        name="margenDeseado"
                        type="number"
                        value={form.margenDeseado}
                        onChange={handleChange}
                        required
                    />

                    <TextField
                        label={
                            <>
                                Precio Sugerido{" "}
                                <span style={{ color: "gray" }}>
                                    (IVA incluido)
                                </span>
                            </>
                        }
                        value={precioSugerido.toFixed(2)}
                        disabled
                        sx={{
                            "& .MuiInputLabel-root.Mui-disabled": {
                                color: "black"
                            },
                            "& .MuiInputLabel-root.Mui-disabled span": {
                                color: "gray"
                            }
                        }}
                    />

                    <TextField
                        label="Precio Final"
                        name="precioFinal"
                        type="number"
                        value={form.precioFinal}
                        onChange={handleChange}
                        required
                    />

                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={
                                    form.compraFacturada
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        compraFacturada:
                                            event.target.checked
                                    })
                                }
                            />
                        }
                        label="La compra tiene factura"
                    />

                    {
                        form.compraFacturada &&
                        costoCapturado > 0 && (

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Costo real sin IVA: $
                                {costoReal.toFixed(2)}
                            </Typography>

                        )
                    }

                    <Button
                        type="submit"
                        disabled={saving}
                        variant="contained">

                        {saving ? "Guardando..." : "Guardar"}

                    </Button>

                </Stack>

            </form>

            <BarcodeScanner
                open={scannerOpen}
                onClose={() =>
                    setScannerOpen(false)
                }
                onDetected={(code) => {

                    setForm((currentForm) => ({
                        ...currentForm,
                        codigoBarras: code
                    }));

                    setScannerOpen(false);
                }}
            />

        </Paper>

    );
}

export default ProductForm;