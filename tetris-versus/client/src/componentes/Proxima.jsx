export default function Proxima({ forma, tipo }) {
  return (
    <div className="proxima">
      <span className="rotulo">Próxima</span>
      <div className="proxima-grade" style={{ gridTemplateColumns: `repeat(${forma[0].length}, 1fr)` }}>
        {forma.flat().map((v, i) => (
          <div key={i} className={`celula pequena ${v ? `t-${tipo}` : 'vazia'}`} />
        ))}
      </div>
    </div>
  );
}
