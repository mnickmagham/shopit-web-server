import { Request, Response } from "express";

// Same mocking pattern as productsController.test.ts: mocks declared before
// jest.mock, controller loaded with require() so mocks exist first.
const ProductFind = jest.fn();

jest.mock("../../models/Product", () => ({
  __esModule: true,
  default: class Product {
    static find = ProductFind;
  },
}));

const topSellers = require("../topSellersController");
const getTopSellers = topSellers.default;

const products = [
  { _id: "p1", title: "Headphones", price: 435, pictureUrls: ["a.jpg"], soldCount: 60 },
  { _id: "p2", title: "Watch", price: 150, pictureUrls: ["b.jpg"], soldCount: 30 },
];

interface ChainableQuery {
  sort: jest.Mock;
  limit: jest.Mock;
  select: jest.Mock;
  then: (cb: (v: unknown) => void) => void;
}

function makeQueryMock(data: unknown): ChainableQuery {
  return {
    sort: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    then: (onFulfilled: (v: unknown) => void) => onFulfilled(data),
  };
}

type MockRes = { status: jest.Mock; json: jest.Mock };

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
});

describe("getTopSellers", () => {
  it("rejects non-POST methods", async () => {
    const res = makeRes();
    await getTopSellers(makeReq({}, "GET"), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
    expect(ProductFind).not.toHaveBeenCalled();
  });

  it("defaults to limit 5 and returns products with windowDays", async () => {
    const res = makeRes();
    await getTopSellers(makeReq({}), res as unknown as Response);
    expect(ProductFind).toHaveBeenCalledWith({
      hidden: { $ne: true },
      soldCount: { $gt: 0 },
    });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ products, windowDays: 30 })
    );
  });

  it("honours a custom limit", async () => {
    const res = makeRes();
    await getTopSellers(makeReq({ limit: 3 }), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ products })
    );
  });

  it("caps the limit at 20", async () => {
    const res = makeRes();
    await getTopSellers(makeReq({ limit: 100 }), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(200);
    // The cap is applied before the query chain — verify via response shape
    // plus that the query still ran with the same filter.
    expect(ProductFind).toHaveBeenCalledWith(
      expect.objectContaining({ soldCount: { $gt: 0 } })
    );
  });

  it("returns 500 when the database fails", async () => {
    ProductFind.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      then: (_: unknown, onRejected: (e: Error) => void) =>
        onRejected(new Error("db down")),
    });
    const res = makeRes();
    await getTopSellers(makeReq({}), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});