# 📱 Agenda de Contatos com Favoritos – React Native + Expo

Este projeto é uma aplicação mobile desenvolvida localmente com **React Native** e **Expo**, que permite ao usuário cadastrar contatos com nome, telefone, e-mail, aniversário e marcar como favorito. Os dados são armazenados localmente usando `AsyncStorage`.

## 🚀 Instalação e Execução

Instale as dependências:

```bash
npm install
```

Inicie o app com Expo:

```bash
npx expo start -c
```

## 📂 Estrutura de Arquivos

```
src/
├── screens/
│   ├── Cadastro.tsx
│   └── Favoritos.tsx
└── utils/
    └── storage.ts
```

## ✅ Exemplo de Contato

```json
{
  "nome": "Maria Souza",
  "telefone": "(00) 0000-0000",
  "email": "maria@email.com",
  "aniversario": "03/06/2003",
  "favorito": true
}
```

## ✍️ Autor

Desenvolvido por [Moises José do Nascimento](https://github.com/moisesmania)