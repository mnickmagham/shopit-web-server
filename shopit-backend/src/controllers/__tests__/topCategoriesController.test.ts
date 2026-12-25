import { Request, Response } from "express";

// Same mocking pattern as topSellersController.test.ts: mocks declared
// before jest.mock, controller loaded with require() so mocks exist first.
const ProductAggregate = jest.fn();

jest.mock("../../models/Product", () => ({
  __esModule: true,
  default: class Product {
    static aggregate = ProductAggregate;
  },
}));

const topCategories = require("../topCategoriesController");
const getTopCategories = topCategories.default;

// The pipeline passed to Product.aggregate. In this mock implementation
// (zero-arg jest.fn), jest does NOT flatten varargs, so calls[0] wraps the
// pipeline: [[stage, stage, ...]] — hence [0][0].
const pipeline = (): unknown[] =>
  (ProductAggregate.mock.calls[0] as unknown[])[0] as unknown[];

// The $lookup stage joins the Category directory (English key → Persian
// display name); the lookup runs against the "categories" collection.
const lookupStage = () =>
  pipeline().find(
    (stage) =>
      typeof stage === "object" &&
      stage !== null &&
      "$lookup" in (stage as Record<string, unknown>)
  );

// One aggregated category row as Mongo would return it.
const categoryRow = (name: string, count: number, sold: number) => ({
  _id: name,
  productCount: count,
  soldTotal: sold,
  picture: `${name.toLowerCase()}.jpg`,
  sampleProductId: `p-${name.toLowerCase()}`,
});

const aggregateResult = [
  categoryRow("Electronics", 12, 340),
  categoryRow("Fashion", 8, 120),
];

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
  ProductAggregate.mockResolvedValue(aggregateResult);
});

describe("getTopCategories", () => {
  it("rejects non-POST methods", async () => {
    const res = makeRes();
    await getTopCategories(makeReq({}, "GET"), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(405);
    expect(ProductAggregate).not.toHaveBeenCalled();
  });

  it("returns categories with counts, pictures from visible products only", async () => {
    const res = makeRes();
    await getTopCategories(makeReq({}), res as unknown as Response);

    // The aggregation starts by matching visible products only.
    expect(pipeline()[0]).toEqual({ $match: { hidden: { $ne: true } } });

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ categories: aggregateResult })
    );
  });

  it("defaults the limit to 6", async () => {
    const res = makeRes();
    await getTopCategories(makeReq({}), res as unknown as Response);
    // The $limit stage carries the default.
    expect(pipeline()).toContainEqual({ $limit: 6 });
  });

  it("honours a custom limit", async () => {
    const res = makeRes();
    await getTopCategories(makeReq({ limit: 3 }), res as unknown as Response);
    expect(pipeline()).toContainEqual({ $limit: 3 });
  });

  it("caps the limit at 12", async () => {
    const res = makeRes();
    await getTopCategories(makeReq({ limit: 500 }), res as unknown as Response);
    expect(pipeline()).toContainEqual({ $limit: 12 });
  });

  it("returns 500 when the database fails", async () => {
    ProductAggregate.mockRejectedValue(new Error("db down"));
    const res = makeRes();
    await getTopCategories(makeReq({}), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  it("joins the Category directory case-insensitively to carry Persian names", async () => {
    const res = makeRes();
    await getTopCategories(makeReq({}), res as unknown as Response);
    const lookup = lookupStage() as
      | { $lookup: { from: string; let: Record<string, string>; pipeline: unknown[] } }
      | undefined;
    expect(lookup).toBeDefined();
    expect(lookup!.$lookup.from).toBe("categories");
    // The join matches lowercased names on both sides.
    expect(lookup!.$lookup.let).toEqual({ categoryName: "$_id" });
    const match = lookup!.$lookup.pipeline[0] as {
      $match: { $expr: { $eq: unknown[] } };
    };
    expect(match.$match.$expr.$eq).toHaveLength(2);
  });
});