import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useAppSelector } from "../app/hooks";

interface PricePoint {
  time: string;
  [key: string]: string | number;
}

interface KrakenPairInfo {
  base: string;
  quote: string;
  status?: string;
}

interface KrakenAssetPairsResponse {
  error: string[];
  result: Record<string, KrakenPairInfo>;
}

interface KrakenTickerInfo {
  c: [string, string];
}

interface KrakenTickerResponse {
  error: string[];
  result: Record<string, KrakenTickerInfo>;
}

const LINE_COLORS = [
  "#14b8a6",
  "#6366f1",
  "#f97316",
  "#ec4899",
  "#84cc16",
];

export default function LiveReportsPage() {
  const selectedCoins = useAppSelector(
    (state) => state.selectedCoins.items,
  );

  const [chartData, setChartData] = useState<
    PricePoint[]
  >([]);

  const [activeSymbols, setActiveSymbols] =
    useState<string[]>([]);

  const [
    unsupportedSymbols,
    setUnsupportedSymbols,
  ] = useState<string[]>([]);

  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] = useState<
    string | null
  >(null);

  const selectedSymbols = useMemo(() => {
    const symbols = selectedCoins.map(
      (coin) => coin.symbol.toUpperCase(),
    );

    return Array.from(new Set(symbols));
  }, [selectedCoins]);

  useEffect(() => {
    if (selectedSymbols.length === 0) {
      setChartData([]);
      setActiveSymbols([]);
      setUnsupportedSymbols([]);
      setError(null);
      setIsLoading(false);

      return;
    }

    let isActive = true;
    let requestInProgress = false;
    let intervalId: number | undefined;

    const controller = new AbortController();

    async function initializeReport(): Promise<void> {
      setIsLoading(true);
      setError(null);
      setChartData([]);

      try {
        /*
         * First we ask Kraken which USD
         * trading pairs are available.
         */
        const pairsResponse = await fetch(
          "/kraken/0/public/AssetPairs?assetVersion=1",
          {
            signal: controller.signal,
          },
        );

        if (!pairsResponse.ok) {
          throw new Error(
            `Unable to load Kraken markets: ${pairsResponse.status}`,
          );
        }

        const pairsData =
          (await pairsResponse.json()) as KrakenAssetPairsResponse;

        if (pairsData.error.length > 0) {
          throw new Error(
            pairsData.error.join(", "),
          );
        }

        /*
         * symbolToPair example:
         *
         * BTC -> BTC/USD
         * ETH -> ETH/USD
         */
        const symbolToPair = new Map<
          string,
          string
        >();

        Object.entries(pairsData.result).forEach(
          ([pairName, pairInfo]) => {
            const base =
              pairInfo.base.toUpperCase();

            const quote =
              pairInfo.quote.toUpperCase();

            if (
              quote === "USD" &&
              pairInfo.status !== "cancel_only"
            ) {
              symbolToPair.set(base, pairName);
            }
          },
        );

        const supported: string[] = [];
        const unsupported: string[] = [];

        selectedSymbols.forEach((symbol) => {
          if (symbolToPair.has(symbol)) {
            supported.push(symbol);
          } else {
            unsupported.push(symbol);
          }
        });

        if (!isActive) {
          return;
        }

        setActiveSymbols(supported);
        setUnsupportedSymbols(unsupported);

        if (supported.length === 0) {
          throw new Error(
            "None of the selected coins has a USD market on Kraken.",
          );
        }

        /*
         * We also need the opposite direction:
         *
         * BTC/USD -> BTC
         */
        const pairToSymbol = new Map<
          string,
          string
        >();

        const requestedPairs: string[] = [];

        supported.forEach((symbol) => {
          const pair = symbolToPair.get(symbol);

          if (pair) {
            requestedPairs.push(pair);
            pairToSymbol.set(pair, symbol);
          }
        });

        async function fetchPrices(): Promise<void> {
          if (requestInProgress) {
            return;
          }

          requestInProgress = true;

          try {
            /*
             * All selected pairs are sent
             * together in ONE request.
             */
            const query = new URLSearchParams({
              pair: requestedPairs.join(","),
              assetVersion: "1",
            });

            const response = await fetch(
              `/kraken/0/public/Ticker?${query.toString()}`,
              {
                signal: controller.signal,
              },
            );

            if (!response.ok) {
              throw new Error(
                `Request failed with status ${response.status}`,
              );
            }

            const data =
              (await response.json()) as KrakenTickerResponse;

            if (data.error.length > 0) {
              throw new Error(
                data.error.join(", "),
              );
            }

            const newPoint: PricePoint = {
              time: new Date().toLocaleTimeString(
                "en-GB",
              ),
            };

            Object.entries(data.result).forEach(
              ([pairName, ticker]) => {
                const symbol =
                  pairToSymbol.get(pairName);

                const price = Number(
                  ticker.c[0],
                );

                if (
                  symbol &&
                  Number.isFinite(price)
                ) {
                  newPoint[symbol] = price;
                }
              },
            );

            if (
              Object.keys(newPoint).length === 1
            ) {
              throw new Error(
                "Kraken did not return price information.",
              );
            }

            if (!isActive) {
              return;
            }

            setChartData((currentData) => {
              const updatedData = [
                ...currentData,
                newPoint,
              ];

              /*
               * Keep only the last
               * 60 seconds.
               */
              return updatedData.slice(-60);
            });

            setError(null);
          } catch (fetchError) {
            if (
              fetchError instanceof DOMException &&
              fetchError.name === "AbortError"
            ) {
              return;
            }

            if (!isActive) {
              return;
            }

            const message =
              fetchError instanceof Error
                ? fetchError.message
                : "Failed to load prices";

            setError(message);
          } finally {
            requestInProgress = false;
          }
        }

        /*
         * First price immediately.
         */
        await fetchPrices();

        /*
         * Then ONE request every second.
         */
        intervalId = window.setInterval(() => {
          void fetchPrices();
        }, 1000);
      } catch (initializationError) {
        if (
          initializationError instanceof
          DOMException &&
          initializationError.name ===
          "AbortError"
        ) {
          return;
        }

        if (!isActive) {
          return;
        }

        const message =
          initializationError instanceof Error
            ? initializationError.message
            : "Failed to initialize live reports";

        setError(message);
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void initializeReport();

    return () => {
      isActive = false;

      controller.abort();

      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, [selectedSymbols]);

  if (selectedCoins.length === 0) {
    return (
      <main className="page live-report-page">
        <section className="empty-report">
          <h1>Live Reports</h1>

          <p>
            No cryptocurrencies have been
            selected yet.
          </p>

          <p>
            Select up to five coins on the Home
            page to view their live prices.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="page live-report-page">
      <header className="report-header">
        <div>
          <h1>Live Reports</h1>

          <p>
            Cryptocurrency prices updated every
            second in USD.
          </p>
        </div>

        <div className="live-indicator">
          <span aria-hidden="true" />
          Live
        </div>
      </header>

      <section className="selected-report-coins">
        {selectedCoins.map((coin) => (
          <span
            className="report-coin-badge"
            key={coin.id}
          >
            {coin.symbol.toUpperCase()}
          </span>
        ))}
      </section>

      {unsupportedSymbols.length > 0 && (
        <p className="live-report-warning">
          Kraken does not provide a USD market
          for:{" "}
          <strong>
            {unsupportedSymbols.join(", ")}
          </strong>
          . These coins will not appear in the
          chart.
        </p>
      )}

      {isLoading && chartData.length === 0 && (
        <p className="status-message">
          Loading live prices...
        </p>
      )}

      {error && (
        <p className="live-report-error">
          Unable to update prices: {error}
        </p>
      )}

      <section className="chart-card">
        {chartData.length > 0 ? (
          <ResponsiveContainer
            width="100%"
            height={420}
          >
            <LineChart
              data={chartData}
              margin={{
                top: 20,
                right: 25,
                bottom: 10,
                left: 15,
              }}
            >
              <CartesianGrid
                strokeDasharray="4 4"
              />

              <XAxis
                dataKey="time"
                minTickGap={25}
              />

              <YAxis
                width={90}
                scale="log"
                domain={[0.1, 100000]}
                allowDataOverflow
                tickFormatter={(value: number) => {
                  if (value >= 1000) {
                    return `$${(value / 1000).toFixed(0)}K`;
                  }

                  if (value >= 1) {
                    return `$${value}`;
                  }

                  return `$${value.toFixed(2)}`;
                }}
              />

              <Tooltip />

              <Legend />

              {activeSymbols.map(
                (symbol, index) => (
                  <Line
                    key={symbol}
                    type="monotone"
                    dataKey={symbol}
                    stroke={
                      LINE_COLORS[
                      index %
                      LINE_COLORS.length
                      ]
                    }
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                    isAnimationActive={false}
                    connectNulls
                  />
                ),
              )}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          !isLoading && (
            <p className="status-message">
              Waiting for price information...
            </p>
          )
        )}
      </section>

      <p className="report-note">
        The chart displays the latest 60
        updates.
      </p>
    </main>
  );
}