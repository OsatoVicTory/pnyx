/** A full address in groups of four characters, so people can compare it. */
export function AddressFull({ address }: { address: string }) {
  const groups = address.match(/.{1,4}/g) ?? [address];
  return (
    <code className="address break-all text-[13px] text-ink" title={address}>
      {groups.join(" ")}
    </code>
  );
}
