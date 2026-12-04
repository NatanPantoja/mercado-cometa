import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Login } from "./pages/login";
import { Dashboard } from "./pages/dashboard";
import { POS } from "./pages/pos";
import { Products } from "./pages/Products"; // <--- Importação da Lista
import { ProductForm } from "./pages/ProductForm"; // <--- Importação do Formulário

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        {/* CORREÇÃO: Usando <POS /> maiúsculo aqui também */}
        <Route path="/pos" element={<POS />} />
        {/* --- ROTAS DE PRODUTOS (NOVAS) --- */}
        <Route path="/products" element={<Products />} /> {/* Lista */}
        <Route path="/products/new" element={<ProductForm />} />{" "}
        {/* Cadastro */}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
