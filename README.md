# Chainsub

Kripto abonelik ve erişim yönetimi paneli.

## Proje Yapısı

```
chainsub/
├── src/                  # Next.js frontend (App Router)
│   ├── app/              # App Router sayfaları
│   ├── components/       # UI bileşenleri
│   └── lib/              # Yardımcı fonksiyonlar
├── backend/              # Node.js + Express API
│   ├── src/              # API kaynak kodları
│   ├── prisma/           # Prisma schema ve migrations
│   └── package.json      # Backend bağımlılıkları
├── package.json          # Frontend bağımlılıkları
└── README.md
```

## Teknolojiler

**Frontend:**
- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS v4
- shadcn/ui

**Backend:**
- Node.js + Express
- TypeScript
- Prisma ORM
- SQLite (development) / PostgreSQL (production)
- Ethers.js (blockchain entegrasyonu)

**Blockchain:**
- Solidity (SubscriptionRegistry contract)
- Ethereum compatible (Sepolia testnet / local Hardhat)

## Başlangıç

### Gereksinimler

- Node.js 18+
- npm

### Kurulum

```bash
# Frontend bağımlılıklarını yükle
npm install

# Backend bağımlılıklarını yükle
cd backend && npm install && cd ..

# Backend environment dosyasını oluştur
cp backend/.env.example backend/.env

# Veritabanı migration'larını uygula
cd backend && npm run db:migrate && cd ..
```

### Geliştirme

**Frontend ve Backend'i aynı anda çalıştır:**

```bash
npm run dev:all
```

**Sadece Frontend:**

```bash
npm run dev
```

Frontend: http://localhost:3000

**Sadece Backend:**

```bash
cd backend
npm run dev
```

API: http://localhost:4000

### Build

```bash
# Her ikisini de build et
npm run build:all

# Sadece frontend
npm run build

# Sadece backend
npm run build:backend
```

### Lint ve Type Check

```bash
# Her ikisi için
npm run lint:all
npm run typecheck:all

# Sadece frontend
npm run lint
npm run typecheck

# Sadece backend
npm run lint:backend
npm run typecheck:backend
```

## API Endpoints

| Endpoint | Method | Açıklama |
|----------|--------|----------|
| `/health` | GET | Health check (database bağlantısı dahil) |
| `/api` | GET | API bilgisi |

## Veritabanı

### Modeller

- **User**: Kullanıcılar (id, email, createdAt)
- **Plan**: Abonelik planları (id, name, priceUsd, durationDays)
- **Subscription**: Kullanıcı abonelikleri (id, userId, planId, status, startedAt, expiresAt)

### Prisma Komutları

```bash
cd backend

# Yeni migration oluştur
npm run db:migrate

# Production'da migration uygula
npm run db:migrate:deploy

# Prisma Studio (veritabanı GUI)
npm run db:studio

# Veritabanını sıfırla (DİKKAT: tüm veriler silinir)
npm run db:reset

# Prisma client'ı yeniden oluştur
npm run db:generate
```

### Migration Rollback

Prisma doğrudan rollback desteklemez. Rollback için:

1. **Development'ta**: `npm run db:reset` ile veritabanını sıfırlayıp migration'ları yeniden uygula
2. **Production'da**: Manuel SQL ile geri alma gerekir

```bash
# Son migration'ı geri almak için (manuel):
# 1. Migration SQL dosyasını incele: backend/prisma/migrations/<timestamp>_<name>/migration.sql
# 2. Ters işlemleri içeren SQL yaz ve çalıştır
# 3. _prisma_migrations tablosundan ilgili kaydı sil

# Veya tüm migration'ları sıfırla (VERİ KAYBI):
cd backend
npm run db:reset
```

**Önemli**: Production'da migration yapmadan önce her zaman veritabanı yedeği alın.

## Environment Variables

Backend `.env` dosyası için `backend/.env.example` dosyasına bakın:

| Değişken | Açıklama |
|----------|----------|
| `DATABASE_URL` | Veritabanı bağlantı URL'i |
| `NOWPAYMENTS_API_KEY` | NOWPayments API anahtarı |
| `WEBHOOK_SECRET` | Webhook doğrulama secret'ı |
| `NODE_ENV` | Ortam (development/production) |
| `PORT` | API port numarası |
| `BLOCKCHAIN_RPC_URL` | Blockchain RPC URL'i (opsiyonel) |
| `BLOCKCHAIN_PRIVATE_KEY` | Contract owner cüzdan private key'i (opsiyonel) |
| `SUBSCRIPTION_CONTRACT_ADDRESS` | Deploy edilmiş contract adresi (opsiyonel) |

## Blockchain Entegrasyonu

### SubscriptionRegistry Contract

Kullanıcıların abonelik durumlarını on-chain olarak saklar. Contract `backend/contracts/SubscriptionRegistry.sol` dosyasında bulunur.

**Özellikler:**
- `setSubscriber(address, endTimestamp)`: Sadece owner çağırabilir
- `isSubscriptionActive(address)`: Abonelik kontrolü
- `getSubscriptionEnd(address)`: Abonelik bitiş tarihi

### Contract Deploy

**Hardhat ile (önerilen):**

```bash
# Ayrı bir klasörde Hardhat projesi oluşturun
mkdir chainsub-contracts && cd chainsub-contracts
npm init -y
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox

# Hardhat başlat
npx hardhat init

# Contract dosyasını kopyala
cp ../chainsub/backend/contracts/SubscriptionRegistry.sol contracts/

# Compile
npx hardhat compile

# Deploy script oluştur (scripts/deploy.js):
```

```javascript
// scripts/deploy.js
const hre = require("hardhat");

async function main() {
  const SubscriptionRegistry = await hre.ethers.getContractFactory("SubscriptionRegistry");
  const registry = await SubscriptionRegistry.deploy();
  await registry.waitForDeployment();
  console.log("SubscriptionRegistry deployed to:", await registry.getAddress());
}

main().catch(console.error);
```

```bash
# Deploy (Sepolia testnet)
npx hardhat run scripts/deploy.js --network sepolia

# Veya local node
npx hardhat node
npx hardhat run scripts/deploy.js --network localhost
```

**Remix ile:**

1. https://remix.ethereum.org adresine gidin
2. `SubscriptionRegistry.sol` dosyasını yükleyin
3. Compile edin (Solidity 0.8.20+)
4. Injected Provider (MetaMask) ile deploy edin
5. Contract adresini kopyalayın

### Backend Yapılandırması

Deploy sonrası `backend/.env` dosyasını güncelleyin:

```env
# Sepolia testnet örneği
BLOCKCHAIN_RPC_URL="https://sepolia.infura.io/v3/YOUR_INFURA_PROJECT_ID"
BLOCKCHAIN_PRIVATE_KEY="0x..." # Owner cüzdanın private key'i
SUBSCRIPTION_CONTRACT_ADDRESS="0x..." # Deploy edilen contract adresi
```

**ÖNEMLİ:**
- Private key'i asla commit etmeyin
- Testnet için ayrı bir cüzdan kullanın
- Sepolia ETH almak için: https://sepoliafaucet.com

### Kullanıcı Wallet Adresi

Kullanıcılar profil ayarlarından wallet adreslerini ekleyebilir. Abonelik oluşturulduğunda:

1. Webhook tetiklenir
2. Subscription veritabanında oluşturulur
3. Kullanıcının wallet adresi varsa, contract'ta `setSubscriber` çağrılır
4. On-chain kayıt güncellenir

## Demo / Test ödemesi

Gerçek para harcamadan akışı test etmek için iki yol:

### 1) Dev simülasyon (QR/ödeme yok)

1. Giriş yap → Planlar → bir planda **Abone ol** → NowPayments sayfasına yönlendirilirsin.
2. Ödeme yapmadan tarayıcıda **geri** dön veya `/payment/cancel` adresine git.
3. Sayfada **"Demo: Ödemeyi simüle et"** kutusu görünür (sadece `NODE_ENV=development`).
4. **"Demo: Tamamla"** butonuna tıkla → ödeme tamamlanmış sayılır, abonelik oluşur.
5. **Dashboard**’a git; aboneliğin ve üyelik içeriği görünür.

Böylece webhook olmadan, tamamen yerelde akışı doğrulayabilirsin.

### 2) NowPayments Sandbox (gerçek API testi)

- Sandbox: https://sandbox.nowpayments.io/ ve https://account-sandbox.nowpayments.io/
- Sandbox’ta hesap aç, API key ve IPN secret al; `.env`’de bunları kullan.
- Sandbox’ta test ödemeleri gerçek para harcamadan tamamlanabilir (dokümantasyonda test case’ler var).

## Lisans

ISC
