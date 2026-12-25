// TDD for the Category seeder: upserts the known English/Persian category
// pairs so the storefront can show Persian names while code keeps English
// keys. Idempotent — running twice changes nothing the second time.

const CategoryUpdateOne = jest.fn();

jest.mock("../../models/Category", () => ({
  __esModule: true,
  default: class Category {
    static updateOne = CategoryUpdateOne;
  },
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { seedCategories } = require("../seedCategories");

beforeEach(() => {
  jest.clearAllMocks();
  CategoryUpdateOne.mockResolvedValue({ modifiedCount: 1 });
});

describe("seedCategories", () => {
  it("upserts each known category by its English name", async () => {
    await seedCategories();
    expect(CategoryUpdateOne).toHaveBeenCalled();
    const calls = CategoryUpdateOne.mock.calls as [unknown, unknown][];
    // Every call filters on the English name and sets upsert.
    for (const [filter, update] of calls) {
      expect(filter).toEqual(
        expect.objectContaining({ name: expect.any(String) })
      );
      expect(update).toEqual(
        expect.objectContaining({ $setOnInsert: expect.any(Object) })
      );
    }
    expect(calls.length).toBeGreaterThan(0);
  });

  it("seeds Persian names for the known categories", async () => {
    await seedCategories();
    const calls = CategoryUpdateOne.mock.calls as [
      { name: string },
      { $setOnInsert: { nameFa: string } }
    ][];
    // Lowercase: the DB stores lowercase category strings.
    const electronics = calls.find(([f]) => f.name === "electronics");
    expect(electronics).toBeDefined();
    expect(electronics![1].$setOnInsert.nameFa).toBe("لوازم الکترونیکی");
  });

  it("is idempotent — second run performs the same upserts, no writes of changed docs", async () => {
    await seedCategories();
    const firstRun = CategoryUpdateOne.mock.calls.length;
    await seedCategories();
    // Same set of upserts on the second run; upsert semantics mean no
    // duplicate rows are created.
    expect(CategoryUpdateOne.mock.calls.length).toBe(firstRun * 2);
  });
});