import {
  createAsyncThunk,
  createSlice,
} from "@reduxjs/toolkit";

interface CoinDetailsApiResponse {
  market_data: {
    current_price: {
      usd: number;
      eur: number;
      ils: number;
    };
  };
}

export interface CoinPriceDetails {
  usd: number;
  eur: number;
  ils: number;
  fetchedAt: number;
}

interface CoinDetailsEntry {
  data: CoinPriceDetails | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

interface CoinDetailsState {
  byId: Record<string, CoinDetailsEntry>;
}

const initialState: CoinDetailsState = {
  byId: {},
};

export const fetchCoinDetails = createAsyncThunk<
  {
    coinId: string;
    prices: CoinPriceDetails;
  },
  string,
  {
    rejectValue: string;
  }
>(
  "coinDetails/fetchCoinDetails",
  async (coinId, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(
          coinId,
        )}`,
      );

      if (!response.ok) {
        throw new Error(
          `Request failed with status ${response.status}`,
        );
      }

      const data =
        (await response.json()) as CoinDetailsApiResponse;

      const currentPrice =
        data.market_data?.current_price;

      if (
        typeof currentPrice?.usd !== "number" ||
        typeof currentPrice?.eur !== "number" ||
        typeof currentPrice?.ils !== "number"
      ) {
        throw new Error(
          "The price information is unavailable",
        );
      }

      return {
        coinId,
        prices: {
          usd: currentPrice.usd,
          eur: currentPrice.eur,
          ils: currentPrice.ils,
          fetchedAt: Date.now(),
        },
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load coin information";

      return rejectWithValue(message);
    }
  },
);

const coinDetailsSlice = createSlice({
  name: "coinDetails",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCoinDetails.pending, (state, action) => {
        const coinId = action.meta.arg;
        const existingEntry = state.byId[coinId];

        state.byId[coinId] = {
          data: existingEntry?.data ?? null,
          status: "loading",
          error: null,
        };
      })

      .addCase(
        fetchCoinDetails.fulfilled,
        (state, action) => {
          const { coinId, prices } = action.payload;

          state.byId[coinId] = {
            data: prices,
            status: "succeeded",
            error: null,
          };
        },
      )

      .addCase(fetchCoinDetails.rejected, (state, action) => {
        const coinId = action.meta.arg;
        const existingEntry = state.byId[coinId];

        state.byId[coinId] = {
          data: existingEntry?.data ?? null,
          status: "failed",
          error:
            action.payload ??
            "Failed to load coin information",
        };
      });
  },
});

export default coinDetailsSlice.reducer;