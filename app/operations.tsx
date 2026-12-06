"use client";
import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Plus, RefreshCw, Package, Wallet, FileBarChart, Settings as SettingsIcon } from "lucide-react";

type Props = { active: string; user: any; money: (n:number)=>string };
type Party = { id:string; name:string };
type Product = { id:string; name:string; variety?:string|null; active?:boolean };
type Account = { id:string; name:string; account_type:string; opening_balance:number };

export function OperationsModule({active,user,money}:Props) {
  const [busy,setBusy]=useState(false), [notice,setNotice]=useState("");
  const [parties,setParties]=useState<Party[]>([]), [products,setProducts]=useState<Product[]>([]);
  const [rows,setRows]=useState<any[]>([]), [accounts,setAccounts]=useState<Account[]>([]);
  const [name,setName]=useState(""), [variety,setVariety]=useState("");
  const [partyId,setPartyId]=useState(""), [productId,setProductId]=useState("");
  const [date,setDate]=useState(new Date().toISOString().slice(0,10));
  const [qty,setQty]=useState(""), [rate,setRate]=useState(""), [paid,setPaid]=useState("0"), [notes,setNotes]=useState("");
  const [accountName,setAccountName]=useState(""), [accountType,setAccountType]=useState("cash"), [accountId,setAccountId]=useState("");
  const [direction,setDirection]=useState("receipt"), [amount,setAmount]=useState(""), [description,setDescription]=useState("");
  const [from,setFrom]=useState(new Date(new Date().getFullYear(),new Date().getMonth(),1).toISOString().slice(0,10));
  const [to,setTo]=useState(new Date().toISOString().slice(0,10));
  const [filterType,setFilterType]=useState("all");

  useEffect(()=>{ if(!user||!supabase)return; void load(); },[user,active]);
  async function load(){
    if(!supabase)return;
    setNotice("");
    if(active==="Purchases"){
      const [tx,ps,cs]=await Promise.all([
        supabase.from("transactions").select("*,parties(name),transaction_items(quantity_kg,rate_per_kg,rice_products(name))").eq("txn_type","purchase").order("txn_date",{ascending:false}),
        supabase.from("rice_products").select("id,name").eq("active",true).order("name"),
        supabase.from("parties").select("id,name").in("party_type",["supplier","both"]).order("name")
      ]);
      if(tx.error||ps.error||cs.error){setNotice(tx.error?.message||ps.error?.message||cs.error?.message||"Could not load purchases.");return;}
      setRows(tx.data||[]);setProducts(ps.data||[]);setParties(cs.data||[]);
      if(!productId&&ps.data?.length)setProductId(ps.data[0].id);
      if(!partyId&&cs.data?.length)setPartyId(cs.data[0].id);
    } else if(active==="Cash & Bank"){
      const [ac,en]=await Promise.all([
        supabase.from("cash_accounts").select("*").order("name"),
        supabase.from("cash_entries").select("*,cash_accounts(name),parties(name)").order("entry_date",{ascending:false}).limit(100)
      ]);
      if(ac.error||en.error){setNotice(ac.error?.message||en.error?.message||"Could not load cash entries.");return;}
      setAccounts(ac.data||[]);setRows(en.data||[]);if(!accountId&&ac.data?.length)setAccountId(ac.data[0].id);
    } else if(active==="Stock"){
      const [st,ps]=await Promise.all([supabase.from("stock_by_product").select("*").order("name"),supabase.from("rice_products").select("*").order("name")]);
      if(st.error||ps.error){setNotice(st.error?.message||ps.error?.message||"Could not load stock.");return;}
      setRows(st.data||[]);setProducts(ps.data||[]);
    } else if(active==="Settings"){
      const {data,error}=await supabase.from("rice_products").select("*").order("name");
      if(error){setNotice(error.message);return;}setProducts(data||[]);
    } else if(active==="Reports"){
      const {data,error}=await supabase.from("transactions").select("*,parties(name),transaction_items(quantity_kg,rate_per_kg,rice_products(name))").gte("txn_date",from).lte("txn_date",to).order("txn_date",{ascending:false});
      if(error){setNotice(error.message);return;}setRows(data||[]);
    }
  }
  async function savePurchase(e:FormEvent){
    e.preventDefault();if(!supabase)return;
    const q=Number(qty),r=Number(rate),t=Number((q*r).toFixed(2)),p=Number(paid);
    if(!partyId||!productId||!(q>0)||r<0||p<0||p>t){setNotice("Please check supplier, product, quantity, rate and paid amount.");return;}
    setBusy(true);setNotice("");
    const invoice="PUR-"+Date.now();
    const {data:txn,error}=await supabase.from("transactions").insert({txn_type:"purchase",invoice_no:invoice,party_id:partyId,txn_date:date,total_amount:t,paid_amount:p,notes:notes.trim()||null,created_by:user?.id}).select("id").single();
    if(error){setBusy(false);setNotice(error.message);return;}
    const {error:itemError}=await supabase.from("transaction_items").insert({transaction_id:txn.id,product_id:productId,quantity_kg:q,rate_per_kg:r});
    if(itemError){await supabase.from("transactions").delete().eq("id",txn.id);setBusy(false);setNotice("Purchase item failed: "+itemError.message);return;}
    setBusy(false);setQty("");setRate("");setPaid("0");setNotes("");setNotice("Purchase saved. Stock ledger will reflect the added KG.");await load();
  }
  async function addAccount(e:FormEvent){
    e.preventDefault();if(!supabase)return;setBusy(true);
    const {error}=await supabase.from("cash_accounts").insert({name:accountName.trim(),account_type:accountType,opening_balance:0});
    setBusy(false);if(error){setNotice(error.message);return;}setAccountName("");setNotice("Account added.");await load();
  }
  async function addCashEntry(e:FormEvent){
    e.preventDefault();if(!supabase)return;const n=Number(amount);
    if(!accountId||!(n>0)){setNotice("Select an account and enter an amount greater than zero.");return;}
    setBusy(true);
    const {error}=await supabase.from("cash_entries").insert({account_id:accountId,direction,amount:n,entry_date:date,description:description.trim()||null,created_by:user?.id});
    setBusy(false);if(error){setNotice(error.message);return;}setAmount("");setDescription("");setNotice("Cash/bank entry saved.");await load();
  }
  async function addProduct(e:FormEvent){
    e.preventDefault();if(!supabase)return;setBusy(true);
    const {error}=await supabase.from("rice_products").insert({name:name.trim(),variety:variety.trim()||null,active:true});
    setBusy(false);if(error){setNotice(error.message);return;}setName("");setVariety("");setNotice("Rice product added.");await load();
  }
  async function toggleProduct(p:Product){
    if(!supabase)return;const {error}=await supabase.from("rice_products").update({active:!p.active}).eq("id",p.id);
    if(error){setNotice(error.message);return;}await load();
  }
  const total=rows.reduce((s,r)=>s+Number(r.total_amount||0),0);
  const paidTotal=rows.reduce((s,r)=>s+Number(r.paid_amount||0),0);
  const fields=<div className="party-fields">
    <label>{active==="Purchases"?"Supplier":"Party"}<select required value={partyId} onChange={e=>setPartyId(e.target.value)}><option value="">Select supplier</option>{parties.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>Rice product<select required value={productId} onChange={e=>setProductId(e.target.value)}><option value="">Select product</option>{products.filter(p=>p.active!==false).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>Date<input type="date" required value={date} onChange={e=>setDate(e.target.value)}/></label>
    <label>Quantity (KG)<input type="number" min="0.001" step="0.001" required value={qty} onChange={e=>setQty(e.target.value)}/></label>
    <label>Rate per KG (PKR)<input type="number" min="0" step="0.01" required value={rate} onChange={e=>setRate(e.target.value)}/></label>
    <label>Paid amount (PKR)<input type="number" min="0" step="0.01" required value={paid} onChange={e=>setPaid(e.target.value)}/></label>
    <label>Notes<input value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Optional"/></label>
  </div>;

  if(!user)return <section className="panel module-panel"><p>Please sign in to use this module.</p></section>;
  return <section className="panel module-panel">
    <div className="panel-head"><div><h3>{active}</h3><p>{active==="Purchases"?"Record rice purchases and supplier balances.":active==="Cash & Bank"?"Manage cash and bank accounts and manual receipts/payments.":active==="Stock"?"Live stock calculated from posted purchases and sales.":active==="Reports"?"Review transaction totals for a selected date range.":"Manage rice products available for transactions."}</p></div><button className="outline" onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button></div>
    {notice&&<p className="notice">{notice}</p>}
    {active==="Purchases"&&<><form className="party-form" onSubmit={savePurchase}><h4>New purchase invoice</h4>{fields}<p className="sale-total">Total: {money(Number(qty||0)*Number(rate||0))} · Balance: {money(Math.max(0,Number(qty||0)*Number(rate||0)-Number(paid||0)))}</p><div className="party-actions"><button className="primary" disabled={busy||!parties.length||!products.length}>{busy?"Saving...":"Save purchase"}</button></div>{(!parties.length||!products.length)&&<p className="muted">Add a supplier and rice product first.</p>}</form><div className="party-table"><div className="party-row sale-row sale-head"><b>Invoice</b><b>Date</b><b>Supplier</b><b>Total</b><b>Paid</b></div>{rows.map(r=><div className="party-row sale-row" key={r.id}><span>{r.invoice_no}</span><span>{r.txn_date}</span><span>{r.parties?.name||"—"}</span><span>{money(Number(r.total_amount))}</span><span>{money(Number(r.paid_amount))}</span></div>)}{!rows.length&&<div className="empty"><b>No purchases recorded</b><p>Your purchase invoices will appear here.</p></div>}</div></>}
    {active==="Cash & Bank"&&<><form className="party-form" onSubmit={addAccount}><h4>Add cash/bank account</h4><div className="party-fields"><label>Account name<input required value={accountName} onChange={e=>setAccountName(e.target.value)} placeholder="e.g. Main Cash"/></label><label>Account type<select value={accountType} onChange={e=>setAccountType(e.target.value)}><option value="cash">Cash</option><option value="bank">Bank</option></select></label></div><button className="primary" disabled={busy}>Add account</button></form><form className="party-form" onSubmit={addCashEntry}><h4>New receipt / payment</h4><div className="party-fields"><label>Account<select required value={accountId} onChange={e=>setAccountId(e.target.value)}><option value="">Select account</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.name} ({a.account_type})</option>)}</select></label><label>Type<select value={direction} onChange={e=>setDirection(e.target.value)}><option value="receipt">Money received</option><option value="payment">Money paid</option></select></label><label>Amount (PKR)<input type="number" min="0.01" step="0.01" required value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Description<input value={description} onChange={e=>setDescription(e.target.value)} placeholder="Details"/></label></div><button className="primary" disabled={busy||!accounts.length}>Save entry</button>{!accounts.length&&<p className="muted">Create an account before adding entries.</p>}</form><div className="party-table"><div className="party-row sale-row sale-head"><b>Date</b><b>Account</b><b>Type</b><b>Amount</b><b>Details</b></div>{rows.map(r=><div className="party-row sale-row" key={r.id}><span>{r.entry_date}</span><span>{r.cash_accounts?.name||"—"}</span><span>{r.direction}</span><span>{money(Number(r.amount))}</span><span>{r.description||"—"}</span></div>)}</div></>}
    {active==="Stock"&&<><div className="metrics"><div className="metric"><span>Total rice varieties</span><strong>{rows.length}</strong><small>Active and inactive products</small></div><div className="metric"><span>Total stock</span><strong>{Number(rows.reduce((s,r)=>s+Number(r.stock_kg||0),0)).toLocaleString("en-PK")} KG</strong><small>Net available quantity</small></div></div><div className="party-table"><div className="party-row"><b>Rice product</b><b>Available stock (KG)</b></div>{rows.map(r=><div className="party-row" key={r.product_id}><span>{r.name}</span><strong>{Number(r.stock_kg||0).toLocaleString("en-PK",{maximumFractionDigits:3})} KG</strong></div>)}{!rows.length&&<div className="empty"><b>No stock products</b><p>Add rice varieties in Settings and record purchases.</p></div>}</div></>}
    {active==="Reports"&&<><div className="party-form"><h4>Report date range</h4><div className="party-fields"><label>From<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label></div><button className="primary" onClick={()=>void load()}>Apply filters</button></div><div className="metrics"><div className="metric"><span>Transaction value</span><strong>{money(total)}</strong><small>{rows.length} invoices</small></div><div className="metric"><span>Paid amount</span><strong>{money(paidTotal)}</strong><small>Recorded against invoices</small></div><div className="metric"><span>Outstanding</span><strong>{money(total-paidTotal)}</strong><small>Invoice balance</small></div></div><div className="party-table"><div className="party-row sale-row sale-head"><b>Invoice</b><b>Date</b><b>Type</b><b>Party</b><b>Total</b></div>{rows.map(r=><div className="party-row sale-row" key={r.id}><span>{r.invoice_no}</span><span>{r.txn_date}</span><span>{r.txn_type}</span><span>{r.parties?.name||"—"}</span><span>{money(Number(r.total_amount))}</span></div>)}</div></>}
    {active==="Settings"&&<><form className="party-form" onSubmit={addProduct}><h4>Add rice product / variety</h4><div className="party-fields"><label>Product name<input required value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. IRRI-6 White Rice"/></label><label>Variety / description<input value={variety} onChange={e=>setVariety(e.target.value)} placeholder="Optional"/></label></div><button className="primary" disabled={busy}><Plus size={16}/> Add product</button></form><div className="party-table"><div className="party-row"><b>Product</b><b>Variety</b><b>Status</b><b>Action</b></div>{products.map(p=><div className="party-row" key={p.id}><span>{p.name}</span><span>{p.variety||"—"}</span><span>{p.active?"Active":"Inactive"}</span><button className="text-btn" onClick={()=>void toggleProduct(p)}>{p.active?"Deactivate":"Activate"}</button></div>)}</div></>}
  </section>;
}
