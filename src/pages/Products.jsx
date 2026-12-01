import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
    Alert, Autocomplete, Accordion, AccordionSummary, AccordionDetails,
    Box, Button, Container, LinearProgress, Paper, Skeleton, Stack,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    TablePagination, TextField, Typography
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ProductForm from "../components/ProductForm";
import BarcodeScanner from "../components/BarcodeScanner";
import { useProducts } from "../hooks/useProducts";
import { saveProductCache } from "../services/productCache";

const money = value => Number(value).toLocaleString("es-MX", {
    style: "currency", currency: "MXN"
});
const normalize = value => String(value ?? "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function Products() {
    const queryClient = useQueryClient();
    const { data, isLoading, isFetching, isError, dataUpdatedAt, refetch } = useProducts();
    const products = data ?? [];
    const [selectedId, setSelectedId] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [initialBarcode, setInitialBarcode] = useState("");
    const [scannerOpen, setScannerOpen] = useState(false);
    const [unknownBarcode, setUnknownBarcode] = useState("");
    const [message, setMessage] = useState("");
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const selected = products.find(p => p.id === selectedId) ?? null;
    const units = products.reduce((sum, p) => sum + Number(p.stockActual ?? 0), 0);
    const safePage = Math.min(page, Math.max(0, Math.ceil(products.length / rowsPerPage) - 1));

    const openForm = (barcode = "") => {
        setInitialBarcode(barcode);
        setUnknownBarcode("");
        setFormOpen(true);
    };

    const handleBarcodeDetected = code => {
        setScannerOpen(false);
        setMessage("");
        const product = products.find(p => p.codigoBarras === code);
        setSelectedId(product?.id ?? null);
        setUnknownBarcode(product ? "" : code);
    };

    const handleProductCreated = async product => {
        const username = localStorage.getItem("username");
        const key = ["products", username];
        if (localStorage.getItem("role") !== "ADMIN" || !username) return;
        await queryClient.cancelQueries({ queryKey: key, exact: true });
        if (localStorage.getItem("username") !== username || localStorage.getItem("role") !== "ADMIN") return;
        if (product?.id != null) {
            const updated = queryClient.setQueryData(key, old => [
                ...(old ?? []).filter(p => p.id !== product.id), product
            ]);
            saveProductCache(username, updated);
            setSelectedId(product.id);
        }
        setFormOpen(false);
        setMessage("Producto registrado correctamente.");
        void queryClient.invalidateQueries({ queryKey: key, exact: true });
    };

    return (
        <Container sx={{ mt: 4, pb: 4 }}>
            <Stack spacing={3}>
                <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1}>
                    <Typography variant="h4">Productos</Typography>
                    <Button variant="contained" onClick={() => formOpen ? setFormOpen(false) : openForm()}>
                        {formOpen ? "Cerrar formulario" : "+ Nuevo producto"}
                    </Button>
                </Stack>
                <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                    <Typography variant="caption" color="text.secondary">
                        {isFetching ? "Sincronizando inventario..." : dataUpdatedAt ? `Última actualización local: ${new Date(dataUpdatedAt).toLocaleString("es-MX")}` : "Inventario aún no descargado"}
                    </Typography>
                    <Button size="small" disabled={isFetching} onClick={() => refetch()}>Sincronizar</Button>
                </Stack>
                {isFetching && data && <LinearProgress />}
                {isError && <Alert severity="warning">{data ? "No se pudo sincronizar. Mostrando la última copia local; precios y stock podrían haber cambiado." : "No se pudo descargar el inventario. Intenta sincronizar nuevamente."}</Alert>}
                {message && <Alert severity="success" onClose={() => setMessage("")}>{message}</Alert>}
                {formOpen && <ProductForm key={initialBarcode} initialBarcode={initialBarcode} products={products} onProductCreated={handleProductCreated} />}
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    {[ ["Productos registrados", products.length], ["Unidades en inventario", units] ].map(([label, value]) => (
                        <Paper key={label} variant="outlined" sx={{ p: 2, flex: 1 }}>
                            <Typography color="text.secondary" variant="body2">{label}</Typography>
                            {isLoading ? <Skeleton width={90} height={48} /> : <Typography variant="h4">{data ? value : "—"}</Typography>}
                        </Paper>
                    ))}
                </Stack>
                <Paper variant="outlined" sx={{ p: 3 }}>
                    <Stack spacing={2}>
                        <Typography variant="h6">Consultar producto</Typography>
                        {isLoading ? <Skeleton variant="rounded" height={56} /> : (
                            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                <Autocomplete sx={{ flex: 1 }} options={products} value={selected}
                                    onChange={(_, p) => { setSelectedId(p?.id ?? null); setUnknownBarcode(""); }}
                                    isOptionEqualToValue={(a,b) => a.id === b.id}
                                    getOptionLabel={p => `${p.nombre} · ${p.sku}`}
                                    filterOptions={(options, state) => {
                                        const terms = normalize(state.inputValue).split(/\s+/);
                                        return options.filter(p => terms.every(term => normalize(`${p.nombre} ${p.sku} ${p.codigoBarras ?? ""}`).includes(term)));
                                    }}
                                    renderOption={(props, p) => {
                                        const { key, ...rest } = props;
                                        return <li key={key} {...rest}><Box><Typography>{p.nombre}</Typography><Typography variant="caption" color="text.secondary">{p.sku} · Stock: {p.stockActual} · {money(p.precioFinal)}</Typography></Box></li>;
                                    }}
                                    renderInput={params => <TextField {...params} label="Buscar producto" placeholder="Nombre, SKU o código de barras" />}
                                    noOptionsText="Sin coincidencias en el catálogo local"
                                />
                                <Button variant="outlined" disabled={!data} onClick={() => setScannerOpen(true)}>📷 Escanear</Button>
                            </Stack>
                        )}
                        {unknownBarcode && <Alert severity="info" action={<Button color="inherit" onClick={() => openForm(unknownBarcode)}>Registrar</Button>}>Código {unknownBarcode} no encontrado en la copia local.</Alert>}
                        {selected && <Paper variant="outlined" sx={{ p: 2 }}>
                            <Stack spacing={2}>
                                <Box><Typography variant="caption" color="text.secondary">{selected.sku}</Typography><Typography variant="h6">{selected.nombre}</Typography></Box>
                                <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 2 }}>
                                    <Box><Typography variant="body2" color="text.secondary">Precio de venta</Typography><Typography variant="h4" color="success.main">{money(selected.precioFinal)}</Typography></Box>
                                    <Box><Typography variant="body2" color="text.secondary">Stock disponible</Typography><Typography variant="h4">{selected.stockActual}</Typography></Box>
                                    <Box><Typography variant="body2" color="text.secondary">Costo promedio</Typography><Typography>{money(selected.costoPromedio)}</Typography></Box>
                                    <Box><Typography variant="body2" color="text.secondary">Margen deseado</Typography><Typography>{Number((Number(selected.margenDeseado) * 100).toFixed(2))}%</Typography></Box>
                                </Box>
                                <Typography variant="caption">Código de barras: {selected.codigoBarras || "Sin registrar"}</Typography>
                            </Stack>
                        </Paper>}
                    </Stack>
                </Paper>
                <Accordion disableGutters>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography>Ver catálogo completo ({products.length})</Typography></AccordionSummary>
                    <AccordionDetails>
                        {isLoading ? <Stack spacing={1}>{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} height={42} />)}</Stack> : <>
                            <TableContainer><Table size="small">
                                <TableHead><TableRow>{["ID", "SKU", "Código de barras", "Nombre", "Costo promedio", "Margen", "Precio final", "Stock"].map(label => <TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead>
                                <TableBody>{products.slice(safePage * rowsPerPage, (safePage + 1) * rowsPerPage).map(p => <TableRow key={p.id}>
                                    <TableCell>{p.id}</TableCell><TableCell>{p.sku}</TableCell><TableCell>{p.codigoBarras || "—"}</TableCell><TableCell>{p.nombre}</TableCell><TableCell>{money(p.costoPromedio)}</TableCell><TableCell>{Number((Number(p.margenDeseado) * 100).toFixed(2))}%</TableCell><TableCell>{money(p.precioFinal)}</TableCell><TableCell>{p.stockActual}</TableCell>
                                </TableRow>)}</TableBody>
                            </Table></TableContainer>
                            <TablePagination component="div" count={products.length} page={safePage} rowsPerPage={rowsPerPage} onPageChange={(_, p) => setPage(p)} onRowsPerPageChange={e => { setRowsPerPage(Number(e.target.value)); setPage(0); }} rowsPerPageOptions={[10, 25, 50]} labelRowsPerPage="Filas por página" />
                        </>}
                    </AccordionDetails>
                </Accordion>
            </Stack>
            <BarcodeScanner open={scannerOpen} onClose={() => setScannerOpen(false)} onDetected={handleBarcodeDetected} />
        </Container>
    );
}
export default Products;
