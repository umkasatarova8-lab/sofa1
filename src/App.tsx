import { useMemo, useState } from 'react';
import ModelViewer from './components/ModelViewer';
import { product } from './data/product';

const formatPrice = (n: number) => n.toLocaleString('ru-RU');

export default function App() {
  const [colorId, setColorId] = useState(product.colors[0].id);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showDecor, setShowDecor] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [qty, setQty] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const color = product.colors.find((c) => c.id === colorId)!;
  const hiddenParts = useMemo(() => (showDecor ? [] : product.decorParts), [showDecor]);

  const showToast = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(null), 2200);
  };

  const addToCart = () => {
    setCartCount((c) => c + qty);
    showToast(`Добавлено в корзину: ${product.title} (${color.name}) × ${qty}`);
  };

  const discount = product.oldPrice
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;

  return (
    <div className="page">
      <header className="header">
        <div className="logo">
          NORD<span>HOME</span>
        </div>
        <nav className="nav">
          <a href="#" className="active">Диваны</a>
          <a href="#">Кресла</a>
          <a href="#">Столы</a>
          <a href="#">Шкафы</a>
          <a href="#">Освещение</a>
        </nav>
        <div className="header__actions">
          <button className="icon-btn" aria-label="Избранное">
            {liked ? '♥' : '♡'}
          </button>
          <button className="icon-btn cart" aria-label="Корзина">
            🛒{cartCount > 0 && <span className="badge">{cartCount}</span>}
          </button>
        </div>
      </header>

      <div className="breadcrumbs">
        Главная / Мягкая мебель / Диваны / <b>{product.title}</b>
      </div>

      <main className="product">
        <section className="product__viewer">
          <ModelViewer
            objPath={product.objPath}
            mtlPath={product.mtlPath}
            recolorMaterial={product.recolorMaterial}
            color={color.hex}
            modelSize={product.modelSize}
            hiddenParts={hiddenParts}
            autoRotate={autoRotate}
            resetKey={resetKey}
          />
          <div className="viewer-toolbar">
            <button
              className={`chip ${autoRotate ? 'chip--on' : ''}`}
              onClick={() => setAutoRotate((v) => !v)}
            >
              {autoRotate ? '⏸ Остановить вращение' : '▶ Автовращение'}
            </button>
            <button
              className={`chip ${showDecor ? '' : 'chip--on'}`}
              onClick={() => setShowDecor((v) => !v)}
            >
              {showDecor ? '🛋 Убрать плед и подушки' : '🛋 Вернуть плед и подушки'}
            </button>
            <button className="chip" onClick={() => setResetKey((k) => k + 1)}>
              ⟲ Сбросить вид
            </button>
            <span className="badge-3d">3D</span>
          </div>
        </section>

        <section className="product__info">
          <p className="subtitle">{product.subtitle}</p>
          <h1>{product.title}</h1>
          <div className="rating">★★★★★ <span>4.9 · 128 отзывов</span></div>

          <div className="price">
            <span className="price__current">
              {formatPrice(product.price)} {product.currency}
            </span>
            {product.oldPrice && (
              <>
                <span className="price__old">
                  {formatPrice(product.oldPrice)} {product.currency}
                </span>
                <span className="price__discount">−{discount}%</span>
              </>
            )}
          </div>

          <p className="description">{product.description}</p>

          <div className="option">
            <div className="option__label">
              Цвет обивки: <b>{color.name}</b>
            </div>
            <div className="swatches">
              {product.colors.map((c) => (
                <button
                  key={c.id}
                  className={`swatch ${c.id === colorId ? 'swatch--active' : ''}`}
                  style={{ background: c.hex }}
                  title={c.name}
                  aria-label={c.name}
                  onClick={() => setColorId(c.id)}
                />
              ))}
            </div>
          </div>

          <div className="buy">
            <div className="qty">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <span>{qty}</span>
              <button onClick={() => setQty((q) => Math.min(10, q + 1))}>+</button>
            </div>
            <button className="btn btn--primary" onClick={addToCart}>
              В корзину
            </button>
            <button
              className={`btn btn--ghost ${liked ? 'btn--liked' : ''}`}
              onClick={() => {
                setLiked((v) => !v);
                showToast(liked ? 'Удалено из избранного' : 'Добавлено в избранное');
              }}
              aria-label="В избранное"
            >
              {liked ? '♥' : '♡'}
            </button>
          </div>
          <button
            className="btn btn--outline"
            onClick={() => showToast('Заявка отправлена! Менеджер перезвонит вам.')}
          >
            Купить в 1 клик
          </button>

          <ul className="features">
            {product.features.map((f) => (
              <li key={f}>✓ {f}</li>
            ))}
          </ul>
        </section>
      </main>

      <section className="specs">
        <h2>Характеристики</h2>
        <dl>
          {product.specs.map((s) => (
            <div className="specs__row" key={s.label}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className="footer">
        © 2026 NORDHOME — мебельный 3D-шоурум. Учебный проект: React + TypeScript + Three.js
      </footer>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
