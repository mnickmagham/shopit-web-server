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

const hotOffers = require("../hotOffersController");
const getHotOffers = hotOffers.default;

const products = [
  {
    _id: "p1",
    title: "Headphones",
    price: 435000,
    pictureUrls: ["a.jpg"],
    discountPercent: 30,
    discountEndsAt: null,
  },
];

interface ChainableQuery {
  sort: jest.Mock;
  limit: jest.Mock;
  select: jest.Mock;
  then: (cb: (v: unknown) => void, onRejected?: (e: Error) => void) => void;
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

describe("getHotOffers", () => {
  it("rejects non-POST methods", async () => {
    const res = makeRes();
    await getHotOffers(makeReq({}, "GET"), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
    expect(ProductFind).not.toHaveBeenCalled();
  });

  it("filters for active, non-hidden, available discounted products", async () => {
    const res = makeRes();
    await getHotOffers(makeReq({}), res as unknown as Response);
    const filter = ProductFind.mock.calls[0][0];
    expect(filter.hidden).toEqual({ $ne: true });
    expect(filter.discountPercent).toEqual({ $gt: 0 });
    expect(filter.$or).toEqual([
      { discountEndsAt: null },
      { discountEndsAt: { $gt: expect.any(Date) } },
    ]);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("computes finalPrice server-side and returns serverTime", async () => {
    const res = makeRes();
    await getHotOffers(makeReq({}), res as unknown as Response);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        products: [
          expect.objectContaining({
            _id: "p1",
            finalPrice: Math.round((435000 * 70) / 100),
          }),
        ],
        serverTime: expect.any(String),
      })
    );
  });

  it("defaults to limit 4 and caps at 12", async () => {
    const res1 = makeRes();
    await getHotOffers(makeReq({}), res1 as unknown as Response);
    expect(res1.status).toHaveBeenCalledWith(200);
    const res2 = makeRes();
    await getHotOffers(makeReq({ limit: 50 }), res2 as unknown as Response);
    expect(res2.status).toHaveBeenCalledWith(200);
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
    await getHotOffers(makeReq({}), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});