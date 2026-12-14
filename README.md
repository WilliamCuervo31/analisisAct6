# AgriMarket (app móvil)

Funcionalidad activa: **Agregar producto** (foto, nombre, precio por kilo, cantidad, valor total del stock) y lista en Inicio.
Pendientes: Productos, Pedidos y Reportes (las pestañas avisan "Próximamente"), ventas y registro de usuarios.

## 1. Backend (Node 22.13 o superior)
    cd backend
    npm install
    npm start          # http://localhost:3000

## 2. App móvil (Expo)
Crea el proyecto base y copia el código:
    npx create-expo-app@latest AgriMarketApp --template blank
    cd AgriMarketApp
    npx expo install expo-image-picker
    (reemplaza App.js por mobile/App.js)
    npx expo start --android      # con el emulador Android abierto

- Emulador Android: ya usa http://10.0.2.2:3000 para llegar al backend.
- Celular real (Expo Go): cambia `API` en App.js por la IP de tu PC, ej. http://192.168.1.20:3000.
