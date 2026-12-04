import axios from "axios";

// Cria a conexão base
export const api = axios.create({
  // Garanta que seu backend esteja rodando nesta porta!
  baseURL: "http://localhost:3333",
});

// INTERCEPTOR DE REQUISIÇÃO 🐱
// Antes de qualquer chamada (login, produtos, dashboard),
// esse código roda e verifica se tem um token salvo.
api.interceptors.request.use((config) => {
  // Tenta pegar o token do armazenamento do navegador
  const token = localStorage.getItem("mercadinho_token");

  // Se tiver token, adiciona no cabeçalho "Authorization"
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// INTERCEPTOR DE RESPOSTA (Opcional, mas recomendado) 🛡️
// Se o backend disser "Token Inválido" (Erro 401),
// a gente desloga o usuário automaticamente.
api.interceptors.response.use(
  (response) => response, // Se deu certo, só passa
  (error) => {
    if (error.response && error.response.status === 401) {
      // Se for erro de autenticação (token expirou ou inválido)
      // Opcional: Limpar o token e mandar pro login
      // localStorage.removeItem('mercadinho_token');
      // window.location.href = '/';
    }
    return Promise.reject(error);
  }
);
