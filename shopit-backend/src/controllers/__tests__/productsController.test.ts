import { Request, Response } from "express";

// Mock fns are declared before jest.mock so the factory (which runs lazily
// when the controller requires the model) finds them already initialized.
// The controller is loaded with require() below (not hoisted like import)
// so the mocks exist before productsController loads the model.
const ProductFind = jest.fn();
const ProductCountDocuments = jest.fn();
const ProductFindById = jest.fn();

jest.mock("../../models/Product", () => ({
  __esModule: true,
  default: class Product {
    static find = ProductFind;
    static countDocuments = ProductCountDocuments;
    static findById = ProductFindById;
  },
}));

const products: Array<{
  _id: string;
  id: string;
  title: string;
  price: number;
  categories: string[];
  description: string;
}> = [
  {
    _id: "p1",
    id: "prod-001",
    title: "Wireless Headphones",
    price: 435,
    categories: ["electronics", "audio"],
    description: "Noise-cancelling headphones",
  },
  {
    _id: "p2",
    id: "prod-002",
    title: "Smart Watch",
    price: 150,
    categories: ["electronics", "wearables"],
    description: "Fitness tracker",
  },
  {
    _id: "p3",
    id: "prod-003",
    title: "Smartphone",
    price: 740,
    categories: ["electronics", "phones"],
    description: '6.5" OLED phone',
  },
];

interface ChainableQuery {
  skip: jest.Mock;
  limit: jest.Mock;
  sort: jest.Mock;
  select: jest.Mock;
  then: (cb: (v: unknown) => void) => void;
}

function makeQueryMock(data: unknown): ChainableQuery {
  const query: ChainableQuery = {
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    then: (onFulfilled: (v: unknown) => void) => onFulfilled(data),
  };
  return query;
}

const productsController = require("../productsController");
const getProducts = productsController.default;
const getProductById = productsController.getProductById;
const getProductsByIds = productsController.getProductsByIds;

type MockRes = {
  status: jest.Mock;
  json: jest.Mock;
};

function makeRes(): MockRes {
  const json = jest.fn().mockReturnThis();
  const status = jest.fn().mockReturnValue({ json }) as unknown as MockRes["status"];
  return { status, json };
}

function makeReq(body?: unknown, method = "POST") {
  return { body, method } as unknown as Request;
}

beforeEach(() => {
  jest.clearAllMocks();
  ProductFind.mockReturnValue(makeQueryMock(products));
  ProductCountDocuments.mockReturnValue(Promise.resolve(products.length));
  ProductFindById.mockImplementation((id: string) =>
    Promise.resolve(products.find((p) => p._id === id) ?? null)
  );
});

describe("getProducts", () => {
  it("excludes hidden products by default", async () => {
    const req = makeReq({});
    const res = makeRes();
    await getProducts(req, res as unknown as Response);
    // The storefront must never see admin-hidden products.
    expect(ProductFind).toHaveBeenCalledWith(
      expect.objectContaining({ hidden: { $ne: true } })
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("projects only storefront fields", async () => {
    const req = makeReq({});
    const res = makeRes();
    await getProducts(req, res as unknown as Response);
    const query = ProductFind.mock.results[0].value as ChainableQuery;
    expect(query.select).toHaveBeenCalled();
    const projection = query.select.mock.calls[0][0] as string;
    // Internal/admin fields must not leak to the public list.
    expect(projection).not.toContain("comments");
    expect(projection).not.toContain("scores");
    expect(projection).not.toContain("soldCount");
    expect(projection).not.toContain("hidden");
  });

  it("sorts server-side for the known sort keys", async () => {
    const req = makeReq({ sort: "price-asc" });
    const res = makeRes();
    await getProducts(req, res as unknown as Response);
    const query = ProductFind.mock.results[0].value as ChainableQuery;
    expect(query.sort).toHaveBeenCalledWith({ price: 1 });
  });

  it("ignores unknown sort keys", async () => {
    const req = makeReq({ sort: "; dropCollection" });
    const res = makeRes();
    await getProducts(req, res as unknown as Response);
    const query = ProductFind.mock.results[0].value as ChainableQuery;
    // An injection attempt must not reach the sort stage as a string.
    const sortArg = query.sort.mock.calls[0]?.[0];
    expect(sortArg).toEqual({});
  });

  it("returns products with pagination defaults", async () => {
    const req = makeReq({});
    const res = makeRes();
    await getProducts(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        products,
        totalProducts: products.length,
        currentPage: 1,
      })
    );
  });

  it("applies skip and limit for pagination", async () => {
    const req = makeReq({ page: 2, limit: 2 });
    const res = makeRes();
    await getProducts(req, res as unknown as Response);
    const query = ProductFind.mock.results[0].value as ChainableQuery;
    expect(query.skip).toHaveBeenCalledWith(2);
    expect(query.limit).toHaveBeenCalledWith(2);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("filters by category case-insensitively", async () => {
    const req = makeReq({ category: "Electronics" });
    const res = makeRes();
    await getProducts(req, res as unknown as Response);
    expect(ProductFind).toHaveBeenCalledWith(
      expect.objectContaining({
        categories: expect.objectContaining({ $regex: expect.any(RegExp) }),
      })
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("filters by search across title and description", async () => {
    const req = makeReq({ search: "watch" });
    const res = makeRes();
    await getProducts(req, res as unknown as Response);
    expect(ProductFind).toHaveBeenCalledWith(
      expect.objectContaining({
        $or: [
          { title: { $regex: "watch", $options: "i" } },
          { description: { $regex: "watch", $options: "i" } },
        ],
      })
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("returns 405 for non-POST methods", async () => {
    const req = makeReq({}, "GET");
    const res = makeRes();
    await getProducts(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.json).toHaveBeenCalledWith({ message: "Method not allowed" });
  });

  it("returns 500 on database error", async () => {
    const errQuery: ChainableQuery = makeQueryMock(null);
    errQuery.then = (onFulfilled) => {
      throw new Error("db down");
    };
    ProductFind.mockReturnValueOnce(errQuery);
    const req = makeReq({});
    const res = makeRes();
    await getProducts(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Internal server error" })
    );
  });
});

describe("getProductById", () => {
  it("returns the product when found", async () => {
    const req = makeReq({ productId: "p1" });
    const res = makeRes();
    await getProductById(req, res as unknown as Response);
    expect(ProductFindById).toHaveBeenCalledWith("p1");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(products[0]);
  });

  it("returns 404 when product not found", async () => {
    ProductFindById.mockResolvedValueOnce(null);
    const req = makeReq({ productId: "nope" });
    const res = makeRes();
    await getProductById(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Product not found" });
  });

  it("returns 405 for non-POST methods", async () => {
    const req = makeReq({}, "GET");
    const res = makeRes();
    await getProductById(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.json).toHaveBeenCalledWith({ message: "Method not allowed" });
  });

  it("returns 500 on database error", async () => {
    ProductFindById.mockRejectedValueOnce(new Error("db down"));
    const req = makeReq({ productId: "p1" });
    const res = makeRes();
    await getProductById(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Internal server error" })
    );
  });
});

describe("getProductsByIds", () => {
  it("returns products matching the given ids", async () => {
    const ids = ["p1", "p2"];
    const req = makeReq({ ids });
    const res = makeRes();
    await getProductsByIds(req, res as unknown as Response);
    expect(ProductFind).toHaveBeenCalledWith({ _id: { $in: ids } });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(products);
  });

  it("returns empty array when no ids match", async () => {
    ProductFind.mockReturnValueOnce(makeQueryMock([]));
    const req = makeReq({ ids: ["missing"] });
    const res = makeRes();
    await getProductsByIds(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([]);
  });

  it("returns 405 for non-POST methods", async () => {
    const req = makeReq({}, "GET");
    const res = makeRes();
    await getProductsByIds(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.json).toHaveBeenCalledWith({ message: "Method not allowed" });
  });

  it("returns 500 on database error", async () => {
    const errQuery: ChainableQuery = makeQueryMock(null);
    errQuery.then = (onFulfilled) => {
      throw new Error("db down");
    };
    ProductFind.mockReturnValueOnce(errQuery);
    const req = makeReq({ ids: ["p1"] });
    const res = makeRes();
    await getProductsByIds(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Internal server error" })
    );
  });
});
