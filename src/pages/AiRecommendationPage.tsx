import { useEffect, useState } from "react";
import { useAppSelector } from "../app/hooks";

interface CoinGeckoDetails {
  name: string;

  market_data: {
    current_price: {
      usd?: number;
    };

    market_cap: {
      usd?: number;
    };

    total_volume: {
      usd?: number;
    };

    price_change_percentage_30d_in_currency?: {
      usd?: number;
    };

    price_change_percentage_60d_in_currency?: {
      usd?: number;
    };

    price_change_percentage_200d_in_currency?: {
      usd?: number;
    };
  };
}

interface CoinAnalysisData {
  name: string;
  currentPrice: number;
  marketCap: number;
  volume24h: number;
  change30d: number;
  change60d: number;
  change200d: number;
}

interface AiRecommendation {
  recommendation: "BUY" | "DO_NOT_BUY";
  explanation: string;
}

function requireNumber(
  value: number | undefined,
  fieldName: string,
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value)
  ) {
    throw new Error(
      `${fieldName} is unavailable for this coin`,
    );
  }

  return value;
}

export default function AiRecommendationPage() {
  const selectedCoins = useAppSelector(
    (state) => state.selectedCoins.items,
  );

  const [selectedCoinId, setSelectedCoinId] =
    useState("");

  const [coinData, setCoinData] =
    useState<CoinAnalysisData | null>(null);

  const [
    recommendation,
    setRecommendation,
  ] = useState<AiRecommendation | null>(null);

  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (selectedCoins.length === 0) {
      setSelectedCoinId("");
      setCoinData(null);
      setRecommendation(null);

      return;
    }

    const coinStillSelected =
      selectedCoins.some(
        (coin) =>
          coin.id === selectedCoinId,
      );

    if (!coinStillSelected) {
      setSelectedCoinId(
        selectedCoins[0].id,
      );

      setCoinData(null);
      setRecommendation(null);
    }
  }, [selectedCoins, selectedCoinId]);

  async function handleAnalyze(): Promise<void> {
    if (!selectedCoinId) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setCoinData(null);
    setRecommendation(null);

    try {
      /*
       * STEP 1:
       * Get market data from CoinGecko.
       */
      const coinResponse = await fetch(
        `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(
          selectedCoinId,
        )}?market_data=true`,
      );

      if (!coinResponse.ok) {
        throw new Error(
          `CoinGecko request failed with status ${coinResponse.status}`,
        );
      }

      const data =
        (await coinResponse.json()) as CoinGeckoDetails;

      const marketData =
        data.market_data;

      const analysisData: CoinAnalysisData = {
        name: data.name,

        currentPrice: requireNumber(
          marketData.current_price.usd,
          "Current price",
        ),

        marketCap: requireNumber(
          marketData.market_cap.usd,
          "Market cap",
        ),

        volume24h: requireNumber(
          marketData.total_volume.usd,
          "24h volume",
        ),

        change30d: requireNumber(
          marketData
            .price_change_percentage_30d_in_currency
            ?.usd,
          "30 day price change",
        ),

        change60d: requireNumber(
          marketData
            .price_change_percentage_60d_in_currency
            ?.usd,
          "60 day price change",
        ),

        change200d: requireNumber(
          marketData
            .price_change_percentage_200d_in_currency
            ?.usd,
          "200 day price change",
        ),
      };

      /*
       * Show the market information
       * on the page.
       */
      setCoinData(analysisData);

      /*
       * STEP 2:
       * Send the market data to our backend.
       *
       * The backend then communicates with OpenAI.
       */
      const aiResponse = await fetch(
        "/api/ai/recommendation",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify(
            analysisData,
          ),
        },
      );

      const aiResult =
        (await aiResponse.json()) as
          | AiRecommendation
          | { error?: string };

      if (!aiResponse.ok) {
        const message =
          "error" in aiResult &&
          aiResult.error
            ? aiResult.error
            : "AI request failed";

        throw new Error(message);
      }

      if (
        !("recommendation" in aiResult) ||
        !("explanation" in aiResult)
      ) {
        throw new Error(
          "Invalid AI response",
        );
      }

      setRecommendation(aiResult);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Failed to analyze coin";

      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  /*
   * If the user has not selected
   * any coins on the Home page.
   */
  if (selectedCoins.length === 0) {
    return (
      <main className="page ai-page">
        <section className="empty-report">
          <h1>AI Recommendation</h1>

          <p>
            No cryptocurrencies have been
            selected yet.
          </p>

          <p>
            Select at least one coin on the
            Home page first.
          </p>
        </section>
      </main>
    );
  }

  const selectedCoin =
    selectedCoins.find(
      (coin) =>
        coin.id === selectedCoinId,
    );

  return (
    <main className="page ai-page">
      <header className="ai-header">
        <h1>AI Recommendation</h1>

        <p>
          Select a cryptocurrency and receive
          an AI-generated assessment.
        </p>
      </header>

      <section className="ai-card">
        <h2>Select a Coin</h2>

        {/* Coin selection */}
        <div className="ai-coin-options">
          {selectedCoins.map((coin) => (
            <label
              key={coin.id}
              className={`ai-coin-option ${
                selectedCoinId === coin.id
                  ? "selected"
                  : ""
              }`}
            >
              <input
                type="radio"
                name="ai-coin"
                value={coin.id}
                checked={
                  selectedCoinId === coin.id
                }
                onChange={() => {
                  setSelectedCoinId(
                    coin.id,
                  );

                  setCoinData(null);
                  setRecommendation(null);
                  setError(null);
                }}
              />

              <span>
                <strong>
                  {coin.symbol.toUpperCase()}
                </strong>

                <small>
                  {coin.name}
                </small>
              </span>
            </label>
          ))}
        </div>

        {/* Analyze button */}
        <button
          className="ai-button"
          type="button"
          disabled={
            !selectedCoinId ||
            isLoading
          }
          onClick={() => {
            void handleAnalyze();
          }}
        >
          {isLoading
            ? "Analyzing..."
            : `Analyze ${
                selectedCoin?.name ??
                "Coin"
              }`}
        </button>

        {/* Error */}
        {error && (
          <p className="ai-error">
            {error}
          </p>
        )}

        {/* Coin market data */}
        {coinData && (
          <section className="market-data-card">
            <h2>{coinData.name}</h2>

            <div className="market-data-grid">
              <div>
                <span>
                  Current Price
                </span>

                <strong>
                  $
                  {coinData.currentPrice.toLocaleString(
                    "en-US",
                  )}
                </strong>
              </div>

              <div>
                <span>
                  Market Cap
                </span>

                <strong>
                  $
                  {coinData.marketCap.toLocaleString(
                    "en-US",
                  )}
                </strong>
              </div>

              <div>
                <span>
                  24h Volume
                </span>

                <strong>
                  $
                  {coinData.volume24h.toLocaleString(
                    "en-US",
                  )}
                </strong>
              </div>

              <div>
                <span>
                  30 Day Change
                </span>

                <strong>
                  {coinData.change30d.toFixed(
                    2,
                  )}
                  %
                </strong>
              </div>

              <div>
                <span>
                  60 Day Change
                </span>

                <strong>
                  {coinData.change60d.toFixed(
                    2,
                  )}
                  %
                </strong>
              </div>

              <div>
                <span>
                  200 Day Change
                </span>

                <strong>
                  {coinData.change200d.toFixed(
                    2,
                  )}
                  %
                </strong>
              </div>
            </div>
          </section>
        )}

        {/* AI Recommendation */}
        {recommendation && (
          <section
            className={`recommendation-result ${
              recommendation.recommendation ===
              "BUY"
                ? "recommendation-buy"
                : "recommendation-avoid"
            }`}
          >
            <span className="recommendation-label">
              AI Recommendation
            </span>

            <h2>
              {recommendation.recommendation ===
              "BUY"
                ? "Consider Buying"
                : "Do Not Buy"}
            </h2>

            <p>
              {recommendation.explanation}
            </p>
          </section>
        )}

        <p className="ai-disclaimer">
          Educational assessment only. This is
          not financial advice.
        </p>
      </section>
    </main>
  );
}