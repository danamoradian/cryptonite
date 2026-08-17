import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import CoinCard from "../components/CoinCard";
import { fetchCoins } from "../features/coins/coinsSlice";

interface HomePageProps {
  searchTerm: string;
}

export default function HomePage({
  searchTerm,
}: HomePageProps) {
  const dispatch = useAppDispatch();

  const { items, status, error } = useAppSelector(
    (state) => state.coins,
  );

  useEffect(() => {
    if (status === "idle") {
      void dispatch(fetchCoins());
    }
  }, [dispatch, status]);

  const normalizedSearch =
    searchTerm.trim().toLowerCase();

  const filteredCoins = items.filter((coin) => {
    const name = coin.name.toLowerCase();
    const symbol = coin.symbol.toLowerCase();

    return (
      name.includes(normalizedSearch) ||
      symbol.includes(normalizedSearch)
    );
  });

  return (
    <main>
      <section className="hero">
        <h1>Cryptonite</h1>
        <p>Explore the world of cryptocurrencies</p>
      </section>

      <section className="coins-section">
        <h2>Cryptocurrencies</h2>

        {status === "loading" && (
          <p className="status-message">
            Loading coins...
          </p>
        )}

        {status === "failed" && (
          <p className="error-message">
            Failed to load coins: {error}
          </p>
        )}

        {status === "succeeded" &&
          filteredCoins.length === 0 && (
            <p className="status-message">
              No matching coins were found.
            </p>
          )}

        <div className="coins-grid">
          {filteredCoins.map((coin) => (
            <CoinCard key={coin.id} coin={coin} />
          ))}
        </div>
      </section>
    </main>
  );
}