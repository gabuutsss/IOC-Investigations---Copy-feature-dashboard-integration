async function testClick() {
  const id = 1; // Ganti dengan ID yang ada
  const res = await fetch(`http://localhost:3000/api/links/${id}/click`, { method: 'POST' });
  console.log(await res.json());
}
testClick();
