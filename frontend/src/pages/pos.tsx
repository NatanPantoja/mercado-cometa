import { useState, useEffect, useRef, useCallback } from "react";
import "../styles/POS.css";
import { api } from "../services/api";
import { AxiosError } from "axios";

// --- TIPOS ---
interface CartItem {
  id: number;
  variantId: string;
  code: string;
  description: string;
  unit: string;
  quantity: number;
  price: number;
  total: number;
}

interface ProductData {
  id: string;
  name: string;
  price: number;
  unit: string;
  sku: string;
}

export function POS() {
  // --- ESTADOS DO CAIXA ---
  const [barcode, setBarcode] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [currentProduct, setCurrentProduct] = useState<ProductData | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);

  // --- ESTADOS DO PAGAMENTO ---
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isConsultationMode, setIsConsultationMode] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<
    "CASH" | "CREDIT_CARD" | "DEBIT_CARD" | "PIX"
  >("CASH");
  const [amountReceived, setAmountReceived] = useState("");

  // Refs
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const paymentInputRef = useRef<HTMLInputElement>(null);

  // Foca no código de barras ao abrir
  useEffect(() => {
    barcodeInputRef.current?.focus();
  }, [cart, isConsultationMode]);

  // --- FUNÇÃO AUXILIAR MEMORIZADA ---
  const openPaymentModal = useCallback(() => {
    if (cart.length === 0) return alert("Carrinho vazio!");
    setIsPaymentModalOpen(true);

    setTimeout(() => {
      paymentInputRef.current?.focus();
      setAmountReceived("");
    }, 100);
  }, [cart]);

  // --- ESCUTAR ATALHOS DE TECLADO GLOBAIS ---
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F5") {
        e.preventDefault();
        openPaymentModal();
      }

      // Q: Alternar Modo Consulta
      if (e.key.toLowerCase() === "q" && !isPaymentModalOpen) {
        e.preventDefault();
        setIsConsultationMode((prev) => !prev);
        setBarcode("");
        setCurrentProduct(null);
        setTimeout(() => barcodeInputRef.current?.focus(), 100);
      }

      if (e.key === "Escape") {
        if (isPaymentModalOpen) setIsPaymentModalOpen(false);
        if (isConsultationMode) setIsConsultationMode(false);
        setCurrentProduct(null);
        setBarcode("");
        setQuantity(1);
        barcodeInputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [isPaymentModalOpen, isConsultationMode, openPaymentModal]);

  // --- CÁLCULOS ---
  const totalAmount = cart.reduce((acc, item) => acc + item.total, 0);

  const change =
    paymentMethod === "CASH"
      ? Math.max(0, Number(amountReceived.replace(",", ".")) - totalAmount)
      : 0;

  // --- BUSCA PRODUTO (Isolada para reuso) ---
  async function fetchProduct(code: string): Promise<ProductData | null> {
    if (!code) return null;
    setIsLoading(true);
    try {
      const response = await api.get(`/variants/barcode/${code}`);
      const data = response.data;
      const productFound = {
        id: data.id,
        name: `${data.product.name} - ${data.name}`,
        price: Number(data.price),
        unit: data.unit,
        sku: data.sku,
      };
      return productFound;
    } catch (error) {
      console.error(error); // CORREÇÃO: Usar a variável error aqui resolve o erro da linha 113
      alert("Produto não encontrado!");
      setBarcode("");
      barcodeInputRef.current?.focus();
      return null;
    } finally {
      setIsLoading(false);
    }
  }

  // --- ADICIONAR AO CARRINHO ---
  function addToCart(product: ProductData) {
    const newItem: CartItem = {
      id: Date.now(),
      variantId: product.id,
      code: barcode,
      description: product.name,
      unit: product.unit,
      quantity: quantity,
      price: product.price,
      total: product.price * quantity,
    };
    setCart((prev) => [...prev, newItem]);
    setBarcode("");
    setQuantity(1);
    setCurrentProduct(null);
    // O useEffect do foco vai cuidar de focar no input
  }

  // --- EVENTO DO ENTER ---
  async function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      if (currentProduct) {
        // Se já tem produto carregado na tela
        if (isConsultationMode) {
          // MODO CONSULTA: Mostra e limpa
          setCurrentProduct(currentProduct);
          setBarcode("");
        } else {
          // MODO VENDA: Insere
          addToCart(currentProduct);
        }
      } else if (barcode) {
        // Se não tem produto, busca primeiro
        const product = await fetchProduct(barcode);
        if (product) {
          if (isConsultationMode) {
            setCurrentProduct(product); // Apenas exibe
            setBarcode("");
          } else {
            addToCart(product); // Já insere direto
          }
        }
      }
    }
  }

  // --- EVENTO DO BOTÃO ---
  async function handleButtonClick() {
    if (currentProduct) {
      if (isConsultationMode) {
        setBarcode("");
        setCurrentProduct(null);
        barcodeInputRef.current?.focus();
      } else {
        addToCart(currentProduct);
      }
    } else if (barcode) {
      const product = await fetchProduct(barcode);
      if (product) {
        if (isConsultationMode) {
          setCurrentProduct(product);
          setBarcode("");
        }
        // Se não for modo consulta, ele já vai aparecer no input para confirmar
      }
    } else {
      alert("Digite um código de barras primeiro.");
      barcodeInputRef.current?.focus();
    }
  }

  // --- FINALIZAR VENDA ---
  async function handleFinishSale() {
    const valorPago = Number(amountReceived.replace(",", "."));

    if (paymentMethod === "CASH" && valorPago < totalAmount) {
      return alert("Valor recebido é menor que o total da venda!");
    }

    try {
      const saleData = {
        paymentMethod: paymentMethod,
        amountPaid: paymentMethod === "CASH" ? valorPago : totalAmount,
        items: cart.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        })),
      };

      await api.post("/sales", saleData);

      alert(`✅ Venda Finalizada!\nTroco: R$ ${change.toFixed(2)}`);

      setCart([]);
      setBarcode("");
      setIsPaymentModalOpen(false);
      setAmountReceived("");
      barcodeInputRef.current?.focus();
    } catch (error) {
      console.error("Erro:", error);
      let message = "Erro desconhecido.";

      // Verificação segura do tipo de erro
      if (error instanceof AxiosError) {
        message =
          error.response?.data?.message ||
          error.response?.data?.error ||
          message;
      } else if (error instanceof Error) {
        message = error.message;
      }

      alert(`ERRO AO VENDER: ${message}`);
    }
  }

  return (
    <div className="pos-container">
      {/* MODAL DE CONSULTA DE PREÇO (AMARELO) */}
      {isConsultationMode && (
        <div className="modal-overlay">
          <div
            className="modal-content"
            style={{ border: "5px solid #f1c40f", backgroundColor: "#fff9c4" }}
          >
            <h2 style={{ color: "#d35400" }}>🔍 CONSULTA DE PREÇO</h2>
            <p>Passe o produto para verificar o valor</p>

            <input
              ref={barcodeInputRef}
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
              placeholder="Ler código..."
              style={{
                padding: "10px",
                fontSize: "20px",
                width: "80%",
                margin: "20px 0",
              }}
            />

            {currentProduct ? (
              <div style={{ marginTop: "20px" }}>
                <h1 style={{ color: "#002b5c", fontSize: "32px" }}>
                  {currentProduct.name}
                </h1>
                <div
                  style={{
                    fontSize: "60px",
                    fontWeight: "bold",
                    color: "#27ae60",
                    margin: "20px 0",
                  }}
                >
                  R$ {currentProduct.price.toFixed(2)}
                </div>
                <p>Unidade: {currentProduct.unit}</p>
              </div>
            ) : (
              <h3 style={{ color: "#7f8c8d", marginTop: "50px" }}>
                AGUARDANDO LEITURA...
              </h3>
            )}

            <div style={{ marginTop: "30px" }}>
              <button
                className="cancel-btn"
                onClick={() => {
                  setIsConsultationMode(false);
                  setCurrentProduct(null);
                  setBarcode("");
                }}
              >
                FECHAR (Esc ou Q)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE PAGAMENTO (VERDE) */}
      {isPaymentModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>FINALIZAR VENDA</h2>
            <div className="payment-summary">
              <h1>
                Total:{" "}
                {totalAmount.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </h1>
            </div>
            <div className="payment-methods">
              <div className="methods-grid">
                <button
                  className={paymentMethod === "CASH" ? "selected" : ""}
                  onClick={() => setPaymentMethod("CASH")}
                >
                  💵 DINHEIRO
                </button>
                <button
                  className={paymentMethod === "CREDIT_CARD" ? "selected" : ""}
                  onClick={() => setPaymentMethod("CREDIT_CARD")}
                >
                  💳 CRÉDITO
                </button>
                <button
                  className={paymentMethod === "DEBIT_CARD" ? "selected" : ""}
                  onClick={() => setPaymentMethod("DEBIT_CARD")}
                >
                  💳 DÉBITO
                </button>
                <button
                  className={paymentMethod === "PIX" ? "selected" : ""}
                  onClick={() => setPaymentMethod("PIX")}
                >
                  💠 PIX
                </button>
              </div>
            </div>
            <div className="payment-input-area">
              <label>Valor Recebido (R$)</label>
              <input
                ref={paymentInputRef}
                type="number"
                placeholder="0,00"
                value={amountReceived}
                onChange={(e) => setAmountReceived(e.target.value)}
                disabled={paymentMethod !== "CASH"}
                onKeyDown={(e) => e.key === "Enter" && handleFinishSale()}
              />
            </div>
            <div className="change-display">
              <span>Troco:</span>
              <span className="change-value">
                {change.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </span>
            </div>
            <div className="modal-actions">
              <button
                className="cancel-btn"
                onClick={() => setIsPaymentModalOpen(false)}
              >
                Cancelar (Esc)
              </button>
              <button className="confirm-btn" onClick={handleFinishSale}>
                CONFIRMAR (Enter)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TELA PRINCIPAL */}
      <header className="pos-header">
        MERCADINHO COMETA - CAIXA 01{" "}
        {isConsultationMode ? "(MODO CONSULTA)" : "(VENDAS)"}
      </header>

      <div className="pos-body">
        <div className="col-left">
          <div className="cupom-header">CUPOM FISCAL</div>
          <div className="cupom-list">
            <table className="cupom-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Descrição</th>
                  <th>Qtd</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {cart.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td>{item.description}</td>
                    <td>{item.quantity}</td>
                    <td>R$ {item.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col-center">
          <div className="barcode-display">
            <div className="barcode-bars">|| ||| || |||</div>
          </div>
          <h2 style={{ margin: 0 }}>
            {barcode ||
              (isConsultationMode
                ? "MODO CONSULTA..."
                : "AGUARDANDO PRODUTO...")}
          </h2>
          <div className="input-group">
            <label>Código de Barras</label>
            <input
              ref={barcodeInputRef}
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escaneie..."
              autoFocus
              disabled={isLoading || isConsultationMode || isPaymentModalOpen}
            />
          </div>
          <div className="input-group">
            <label>Último Item Lido</label>
            <input
              type="text"
              disabled
              value={currentProduct?.name || ""}
              style={{ fontWeight: "bold", color: "#333", fontSize: "20px" }}
            />
          </div>
          <div style={{ display: "flex", gap: "10px", width: "100%" }}>
            <div className="input-group">
              <label>Qtd</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                min={1}
              />
            </div>
            <div className="input-group">
              <label>Preço</label>
              <input
                type="text"
                disabled
                value={
                  currentProduct ? `R$ ${currentProduct.price.toFixed(2)}` : ""
                }
              />
            </div>
          </div>
          <div className="input-group">
            <label>Total Item</label>
            <input
              type="text"
              disabled
              style={{ fontWeight: "bold", color: "blue", fontSize: "22px" }}
              value={
                currentProduct
                  ? `R$ ${(currentProduct.price * quantity).toFixed(2)}`
                  : ""
              }
            />
          </div>

          <div
            style={{
              display: "flex",
              gap: "10px",
              width: "100%",
              marginTop: "10px",
            }}
          >
            <button
              className="footer-btn"
              style={{ flex: 1, backgroundColor: "#ffcc80", color: "#333" }}
              onClick={() => {
                setBarcode("");
                setCurrentProduct(null);
                setQuantity(1);
                barcodeInputRef.current?.focus();
              }}
            >
              Nova Consulta (Esc)
            </button>

            <button
              className="btn-inserir"
              onClick={handleButtonClick}
              style={{
                flex: 2,
                margin: 0,
                opacity: currentProduct || barcode ? 1 : 0.5,
              }}
            >
              {currentProduct
                ? "INSERIR NO CARRINHO (Enter)"
                : "BUSCAR / INSERIR (Enter)"}
            </button>
          </div>

          <div
            style={{ marginTop: "10px", width: "100%", textAlign: "center" }}
          >
            <p style={{ margin: 0, fontWeight: "bold", color: "#0277bd" }}>
              DICA: Aperte 'Q' para Consultar Preço
            </p>
          </div>
        </div>

        <div className="col-right">
          <div className="info-box total">SUBTOTAL</div>
          <div className="big-total">
            {totalAmount.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </div>

          <div className="info-box">DESCONTOS</div>
          <div className="info-box" style={{ backgroundColor: "white" }}>
            R$ 0,00
          </div>

          <div className="info-box">VALOR RECEBIDO</div>
          <div className="info-box" style={{ backgroundColor: "white" }}>
            R$ 0,00
          </div>

          <div className="info-box troco">TROCO</div>
          <div className="big-total" style={{ fontSize: "36px", color: "red" }}>
            R$ 0,00
          </div>

          <button className="btn-lancar" onClick={openPaymentModal}>
            FINALIZAR VENDA (F5)
          </button>
        </div>
      </div>

      <footer className="pos-footer">
        <button className="footer-btn">Novo</button>
        <button className="footer-btn">Cliente</button>
        <button
          className="footer-btn danger"
          onClick={() => {
            setCart([]);
            setBarcode("");
          }}
        >
          Cancelar
        </button>
        <button className="footer-btn active" onClick={openPaymentModal}>
          Finalizar
        </button>
        <button className="footer-btn">Sair</button>
      </footer>
    </div>
  );
}
