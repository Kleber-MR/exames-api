# Exames API

API backend para recebimento e integração de pedidos de exame, documentos e eventos de chegada de exame. Desenvolvida como parte de um desafio técnico com foco em clareza arquitetural, rastreabilidade e confiabilidade.

---

## Sumário

- [Visão geral](#visão-geral)
- [Decisões técnicas](#decisões-técnicas)
- [Arquitetura](#arquitetura)
- [Pré-requisitos](#pré-requisitos)
- [Como executar](#como-executar)
- [Endpoints](#endpoints)
- [Exemplos de uso](#exemplos-de-uso)
- [Regras de negócio](#regras-de-negócio)
- [Testes](#testes)
- [Estrutura do projeto](#estrutura-do-projeto)

---

## Visão geral

A aplicação recebe três tipos de entrada — pedidos, documentos e eventos de exame — e os relaciona automaticamente com base em regras de negócio definidas. O estado de integração de cada pedido e documento é gerenciado de forma explícita, permitindo rastrear exatamente o que foi vinculado e o que ainda está pendente.

---

## Decisões técnicas

### Por que NestJS?

NestJS foi escolhido por oferecer uma arquitetura modular e opinativa que favorece a separação de responsabilidades desde o início. A injeção de dependências nativa facilita a testabilidade — cada service pode ser testado isoladamente com mocks, sem necessidade de bibliotecas externas. Comparado a um Express puro, o NestJS entrega estrutura, validação e tratamento de erros de forma padronizada, reduzindo decisões de arquitetura durante o desenvolvimento.

### Por que Prisma ORM?

O Prisma gera tipos TypeScript diretamente a partir do schema do banco, eliminando uma classe inteira de erros em tempo de execução. Operações como `upsert`, `findUnique` com índices únicos e `updateMany` são atômicas e expressivas. O schema declarativo também serve como documentação viva do banco de dados, facilitando a leitura e a evolução do modelo de dados ao longo do tempo.

### Por que PostgreSQL?

O modelo de dados envolve relações entre entidades (pedidos, exames, documentos) com regras de unicidade e consistência. O PostgreSQL garante integridade referencial via chaves estrangeiras e suporta constraints de unicidade compostas — como a combinação `codigoDocumento + codigoPedido` — que são fundamentais para as regras de negócio desta aplicação.

### Por que Docker Compose?

O Docker Compose permite que qualquer pessoa suba a aplicação completa — API e banco de dados — com um único comando, sem instalar dependências locais além do Docker. O build usa multi-stage para separar o ambiente de compilação do ambiente de produção, resultando em uma imagem final menor e sem ferramentas de desenvolvimento.

### Por que class-validator?

A validação via DTOs com `class-validator` garante que dados inválidos sejam rejeitados na entrada com resposta `400 Bad Request` automática, sem lógica de validação manual nos services. Isso mantém os services focados exclusivamente nas regras de negócio.

### Modelo de integração com flag explícita

A flag `integrado` nos modelos `Pedido` e `Documento` representa o estado de vinculação de forma consultável e direta. Essa abordagem evita joins complexos para verificar o status e torna o estado visível em qualquer consulta simples.

### Tabela intermediária `PedidoExame`

A relação entre `Pedido` e `Exame` é many-to-many com dados adicionais (`codigoItemPedido`, `nomeProcedimento`), o que exige uma tabela intermediária explícita. O Prisma não suporta dados extras em relações implícitas, portanto o modelo `PedidoExame` foi criado para representar essa associação com seus atributos próprios.

---

## Arquitetura

```
src/
├── common/
│   └── filters/
│       └── http-exception.filter.ts   # Tratamento centralizado de erros
├── prisma/
│   ├── prisma.module.ts
│   └── prisma.service.ts              # Conexão com o banco via PrismaClient
└── modules/
    ├── pedidos/
    │   ├── dto/
    │   │   └── create-pedido.dto.ts
    │   ├── pedidos.controller.ts
    │   ├── pedidos.service.ts
    │   └── pedidos.module.ts
    ├── documentos/
    │   ├── dto/
    │   │   └── create-documento.dto.ts
    │   ├── documentos.controller.ts
    │   ├── documentos.service.ts
    │   └── documentos.module.ts
    └── exames/
        ├── dto/
        │   └── create-exame.dto.ts
        ├── exames.controller.ts
        ├── exames.service.ts
        └── exames.module.ts
```

Cada módulo encapsula seu próprio controller, service e DTOs. O `PrismaModule` é declarado como `@Global()`, tornando o `PrismaService` disponível em todos os módulos sem importação repetida.

---

## Pré-requisitos

- [Node.js 20+](https://nodejs.org/)
- [Docker](https://www.docker.com/) e [Docker Compose](https://docs.docker.com/compose/)

---

## Como executar

### Opção 1 — Docker Compose (recomendado)

Sobe a API e o banco juntos:

```bash
docker-compose up --build
```

A API estará disponível em `http://localhost:3000`.

Para parar:
```bash
docker-compose down
```

Para parar e remover os dados do banco:
```bash
docker-compose down -v
```

---

### Opção 2 — Execução local

**1. Instale as dependências:**
```bash
npm install
```

**2. Configure o arquivo `.env` na raiz:**
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/exames_db"
```

**3. Suba o banco via Docker:**
```bash
docker-compose up postgres -d
```

**4. Execute as migrations:**
```bash
npx prisma migrate dev
```

**5. Inicie a aplicação:**
```bash
npm run start:dev
```

---

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/pedidos` | Recebe um pedido de exame |
| `GET` | `/pedidos/:codigoPedido` | Consulta um pedido pelo código |
| `POST` | `/documentos` | Recebe um documento vinculado a um pedido |
| `GET` | `/documentos/:codigoPedido` | Lista documentos de um pedido |
| `POST` | `/exames` | Registra a chegada de um exame |
| `GET` | `/exames/:accessionNumber` | Consulta um exame pelo AccessionNumber |

---

## Exemplos de uso

### POST /pedidos

```json
{
  "CodigoPedido": 616,
  "NomePaciente": "ALEFHER MONTONI DE ALMEIDA",
  "DataNascimento": "19970601",
  "Sexo": "M",
  "CodUnidade": 104,
  "Exames": [
    {
      "CodigoItemPedido": 930,
      "AccessionNumber": "930",
      "Modalidade": "CR",
      "NomeProcedimento": "RX ANTEBRACO ESQUERDO"
    }
  ]
}
```

### POST /documentos

```json
{
  "CodigoDocumento": 251,
  "CodigoPedido": 616,
  "NomeDocumento": "PEDIDO",
  "Documento": "base64"
}
```

### POST /exames

```json
{
  "AccessionNumber": "930",
  "NomePaciente": "ALEFHER MONTONI DE ALMEIDA",
  "Modalidade": "CR",
  "Status": "NOVO"
}
```

---

## Regras de negócio

| Cenário | Comportamento |
|---------|--------------|
| Pedido chega sem exame correspondente | Salvo com `integrado: false` |
| Pedido chega e já existe exame com mesmo AccessionNumber | Salvo com `integrado: true` |
| Pedido chega novamente com novo exame | Apenas o exame novo é adicionado |
| Documento chega para pedido não integrado | Salvo com `integrado: false` |
| Documento duplicado | Retorna erro `409 Conflict` |
| Exame chega referente a pedido existente | Pedido marcado como `integrado: true` e documentos pendentes vinculados automaticamente |

---

## Testes

Rodar todos os testes:
```bash
npm run test
```

Rodar com cobertura:
```bash
npm run test:cov
```

Cobertura dos módulos principais:

| Módulo | Statements | Funções | Linhas |
|--------|-----------|---------|--------|
| `pedidos.service` | 100% | 100% | 100% |
| `pedidos.controller` | 100% | 100% | 100% |
| `documentos.service` | 100% | 100% | 100% |
| `documentos.controller` | 100% | 100% | 100% |
| `exames.service` | 100% | 100% | 100% |
| `exames.controller` | 100% | 100% | 100% |

Os testes são unitários e usam mocks do `PrismaService`, garantindo que cada camada seja testada de forma isolada, sem dependência de banco de dados.