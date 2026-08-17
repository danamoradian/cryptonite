import {
  createAsyncThunk,
  createSlice,
} from "@reduxjs/toolkit";

export interface Coin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
}

interface CoinsState {
  items: Coin[];
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
}

const initialState: CoinsState = {
  items: [],
  status: "idle",
  error: null,
};

export const fetchCoins = createAsyncThunk<
  Coin[],
  void,
  { rejectValue: string }
>("coins/fetchCoins", async (_, { rejectWithValue }) => {
  try {
    const url =
      "https://api.coingecko.com/api/v3/coins/markets" +
      "?vs_currency=usd" +
      "&order=market_cap_desc" +
      "&per_page=100" +
      "&page=1" +
      "&sparkline=false";

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    return (await response.json()) as Coin[];
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to load coins";

    return rejectWithValue(message);
  }
});

const coinsSlice = createSlice({
  name: "coins",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCoins.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchCoins.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchCoins.rejected, (state, action) => {
        state.status = "failed";
        state.error =
          action.payload ?? "Failed to load coins";
      });
  },
});

export default coinsSlice.reducer;