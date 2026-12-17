import { Request, Response } from "express";

// Model mock in the same idiom as productsController.test.ts: a class with
// statics the controller can call. The update tests lean on the fact that
// the mock's UpdateById reads the same `products` array, so an "update then
// list" flow is exercised end-to-end through one fake store.
const ProductFind = jest.fn();
const ProductCountDocuments = jest.fn();
const ProductDistinct = jest.fn();
const ProductUpdateById = jest.fn();
const ProductFindByIdAndDelete = jest.fn();

let productStore: Record<string, unknown>[] = [];

jest.mock("../../models/Product", () => ({
  __esModule: true,
  default: class Product {
    static find = ProductFind;
    static countDocuments = ProductCountDocuments;
    static distinct = ProductDistinct;
    static findByIdAndUpdate = ProductUpdateById;
    static findByIdAndDelete = ProductFindByIdAndDelete;
  },
}));

const productsController = require("../adminProductsController");
const listAdminProducts = productsController.listAdminProducts;
const getAdminCategories = productsController.getAdminCategories;
const updateAdminProducts = productsController.updateAdminProducts;
const deleteAdminProduct = productsController.deleteAdminProduct;

type MockRes = {
  status: jest.Mock;
  json: jest.Mock;
};

function makeRes(): MockRes {
  const json = jest.fn().mockReturnThis();
  const status = jest
    .fn()
    .mockReturnValue({ json }) as unknown as MockRes["status"];
  return { status, json };
}

function makeReq(body?: unknown, method = "POST") {
  return { body, method } as unknown as Request;
}

interface ChainableQuery {
  skip: jest.Mock;
  limit: jest.Mock;
  sort: jest.Mock;
  then: (cb: (v: unknown) => void) => void;
}

function makeQueryMock(data: unknown): ChainableQuery {
  const query: ChainableQuery = {
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    then: (onFulfilled: (v: unknown) => void) => onFulfilled(data),
  };
  return query;
}

function seed(items: Record<string, unknown>[]) {
  productStore = items.map((p) => ({ ...p }));
}

const baseProduct = {
  _id: "p1",
  id: "prod-001",
  title: "Wireless Headphones",
  available: 1,
  price: 435,
  categories: ["electronics"],
  description: "Noise-cancelling",
  hidden: false,
};

beforeEach(() => {
  jest.clearAllMocks();
  seed([baseProduct]);
  ProductFind.mockReturnValue(makeQueryMock(productStore));
  ProductCountDocuments.mockResolvedValue(productStore.length);
});

describe("listAdminProducts", () => {
  it("returns products with hidden ones included by default", async () => {
    seed([
      { ...baseProduct },
      { ...baseProduct, _id: "p2", title: "Hidden Thing", hidden: true },
    ]);
    ProductFind.mockReturnValue(makeQueryMock(productStore));
    ProductCountDocuments.mockResolvedValue(productStore.length);
    const req = makeReq({});
    const res = makeRes();
    await listAdminProducts(req, res as unknown as Response);
    // No hidden filter in the query: the admin sees what the customer cannot.
    expect(ProductFind).toHaveBeenCalledWith({});
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        totalProducts: 2,
        currentPage: 1,
        totalPages: 1,
      })
    );
  });

  it("filters by search across title and description", async () => {
    const req = makeReq({ search: "head" });
    const res = makeRes();
    await listAdminProducts(req, res as unknown as Response);
    expect(ProductFind).toHaveBeenCalledWith(
      expect.objectContaining({
        $or: [
          { title: { $regex: "head", $options: "i" } },
          { description: { $regex: "head", $options: "i" } },
        ],
      })
    );
  });

  it("filters by category case-insensitively", async () => {
    const req = makeReq({ category: "Electronics" });
    const res = makeRes();
    await listAdminProducts(req, res as unknown as Response);
    expect(ProductFind).toHaveBeenCalledWith(
      expect.objectContaining({
        categories: expect.objectContaining({ $regex: expect.any(RegExp) }),
      })
    );
  });

  it("can filter to only-unavailable items", async () => {
    const req = makeReq({ availableOnly: true });
    const res = makeRes();
    await listAdminProducts(req, res as unknown as Response);
    expect(ProductFind).toHaveBeenCalledWith(
      expect.objectContaining({ available: { $in: [0, false] } })
    );
  });

  it("paginates with skip and limit", async () => {
    const req = makeReq({ page: 3, limit: 5 });
    const res = makeRes();
    await listAdminProducts(req, res as unknown as Response);
    const query = ProductFind.mock.results[0].value as ChainableQuery;
    expect(query.skip).toHaveBeenCalledWith(10);
    expect(query.limit).toHaveBeenCalledWith(5);
  });

  it("returns 405 for non-POST", async () => {
    const req = makeReq({}, "GET");
    const res = makeRes();
    await listAdminProducts(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
  });

  it("returns 500 on database error", async () => {
    const errQuery: ChainableQuery = makeQueryMock(null);
    errQuery.then = () => {
      throw new Error("db down");
    };
    ProductFind.mockReturnValueOnce(errQuery);
    const req = makeReq({});
    const res = makeRes();
    await listAdminProducts(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe("getAdminCategories", () => {
  it("returns the distinct categories sorted", async () => {
    ProductDistinct.mockResolvedValue(["audio", "electronics", "phones"]);
    const req = makeReq({});
    const res = makeRes();
    await getAdminCategories(req, res as unknown as Response);
    expect(ProductDistinct).toHaveBeenCalledWith("categories");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      categories: ["audio", "electronics", "phones"],
    });
  });

  it("returns 405 for non-POST", async () => {
    const req = makeReq({}, "GET");
    const res = makeRes();
    await getAdminCategories(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
  });

  it("returns 500 on database error", async () => {
    ProductDistinct.mockRejectedValueOnce(new Error("db down"));
    const req = makeReq({});
    const res = makeRes();
    await getAdminCategories(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe("updateAdminProducts", () => {
  it("updates matching products and reports them", async () => {
    ProductUpdateById.mockImplementation((id: string, patch: object) => {
      const idx = productStore.findIndex((p) => p._id === id);
      if (idx === -1) return Promise.resolve(null);
      productStore[idx] = { ...productStore[idx], ...patch };
      return Promise.resolve(productStore[idx]);
    });
    const req = makeReq({
      changes: [{ id: "p1", patch: { title: "New Title", price: 500 } }],
    });
    const res = makeRes();
    await updateAdminProducts(req, res as unknown as Response);
    expect(ProductUpdateById).toHaveBeenCalledWith("p1", {
      title: "New Title",
      price: 500,
    }, { new: true });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        updated: [
          expect.objectContaining({ _id: "p1", title: "New Title", price: 500 }),
        ],
        failed: [],
      })
    );
    // The change really landed in the store — list reads it back.
    expect(productStore[0].title).toBe("New Title");
  });

  it("reports a missing product in failed without touching the others", async () => {
    ProductUpdateById.mockImplementation((id: string, patch: object) => {
      const idx = productStore.findIndex((p) => p._id === id);
      if (idx === -1) return Promise.resolve(null);
      productStore[idx] = { ...productStore[idx], ...patch };
      return Promise.resolve(productStore[idx]);
    });
    seed([baseProduct, { ...baseProduct, _id: "p2", title: "Second" }]);
    const req = makeReq({
      changes: [
        { id: "p1", patch: { title: "A" } },
        { id: "ghost", patch: { title: "B" } },
      ],
    });
    const res = makeRes();
    await updateAdminProducts(req, res as unknown as Response);
    const body = res.json.mock.calls[0][0];
    expect(body.updated).toHaveLength(1);
    expect(body.updated[0]._id).toBe("p1");
    expect(body.failed).toHaveLength(1);
    expect(body.failed[0]).toMatchObject({ id: "ghost" });
  });

  it("rejects invalid patches per item without throwing on the batch", async () => {
    const req = makeReq({
      changes: [
        { id: "p1", patch: { price: -5 } },
        { id: "p1", patch: { title: 42 } },
        { id: "p1", patch: { bogusField: "x" } },
      ],
    });
    const res = makeRes();
    await updateAdminProducts(req, res as unknown as Response);
    expect(ProductUpdateById).not.toHaveBeenCalled();
    const body = res.json.mock.calls[0][0];
    expect(body.failed).toHaveLength(3);
    expect(body.updated).toHaveLength(0);
  });

  it("accepts valid full-field patches including arrays", async () => {
    ProductUpdateById.mockResolvedValue({ ...baseProduct, tags: ["sale"] });
    const req = makeReq({
      changes: [
        {
          id: "p1",
          patch: {
            title: "T",
            available: true,
            hidden: true,
            price: 10,
            description: "d",
            pictureUrls: ["http://x/a.png"],
            categories: ["electronics"],
            tags: ["sale"],
            options: ["red"],
            info: [{ infoTitle: "warranty", info: "12 months" }],
          },
        },
      ],
    });
    const res = makeRes();
    await updateAdminProducts(req, res as unknown as Response);
    expect(ProductUpdateById).toHaveBeenCalledTimes(1);
    const [, patch] = ProductUpdateById.mock.calls[0];
    expect(patch.pictureUrls).toEqual(["http://x/a.png"]);
    expect(patch.info).toEqual([{ infoTitle: "warranty", info: "12 months" }]);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("rejects an empty or malformed changes array with 400", async () => {
    for (const body of [{}, { changes: [] }, { changes: "x" }, { changes: [{}] }]) {
      const req = makeReq(body);
      const res = makeRes();
      await updateAdminProducts(req, res as unknown as Response);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(ProductUpdateById).not.toHaveBeenCalled();
    }
  });

  it("returns 405 for non-POST", async () => {
    const req = makeReq({ changes: [] }, "GET");
    const res = makeRes();
    await updateAdminProducts(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
  });

  it("returns 500 when the database throws mid-batch", async () => {
    ProductUpdateById.mockRejectedValueOnce(new Error("db down"));
    const req = makeReq({ changes: [{ id: "p1", patch: { title: "x" } }] });
    const res = makeRes();
    await updateAdminProducts(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe("deleteAdminProduct", () => {
  it("deletes the product and reports it", async () => {
    ProductFindByIdAndDelete.mockImplementation((id: string) => {
      const idx = productStore.findIndex((p) => p._id === id);
      if (idx === -1) return Promise.resolve(null);
      const [removed] = productStore.splice(idx, 1);
      return Promise.resolve(removed);
    });
    const req = makeReq({ id: "p1" });
    const res = makeRes();
    await deleteAdminProduct(req, res as unknown as Response);
    expect(ProductFindByIdAndDelete).toHaveBeenCalledWith("p1");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Product deleted", id: "p1" })
    );
    expect(productStore).toHaveLength(0);
  });

  it("reports 404 for a missing id", async () => {
    ProductFindByIdAndDelete.mockResolvedValue(null);
    const req = makeReq({ id: "ghost" });
    const res = makeRes();
    await deleteAdminProduct(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it("rejects a non-string id with 400", async () => {
    for (const body of [{}, { id: 42 }, { id: "" }]) {
      const req = makeReq(body);
      const res = makeRes();
      await deleteAdminProduct(req, res as unknown as Response);
      expect(res.status).toHaveBeenCalledWith(400);
    }
    expect(ProductFindByIdAndDelete).not.toHaveBeenCalled();
  });

  it("returns 405 for non-POST", async () => {
    const req = makeReq({ id: "p1" }, "GET");
    const res = makeRes();
    await deleteAdminProduct(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
  });

  it("returns 500 when the database throws", async () => {
    ProductFindByIdAndDelete.mockRejectedValue(new Error("db down"));
    const req = makeReq({ id: "p1" });
    const res = makeRes();
    await deleteAdminProduct(req, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});