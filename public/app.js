const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch (e) { } }, del: k => { try { localStorage.removeItem(k) } catch (e) { } } };
let tok = LS.get('tok'), me = null, view = '', P = {}, mode = 'l';
const money = n => 'Rs. ' + Number(n).toLocaleString('en-PK');
async function api(p, m = 'GET', b) {
    const r = await fetch('/api' + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: b ? JSON.stringify(b) : undefined });
    let d = {}; try { d = await r.json() } catch (e) { }
    if (!r.ok) { if (r.status === 401 && tok && p !== '/auth/login') logout(); const x = d.detail; throw new Error(Array.isArray(x) ? (x[0].loc.slice(-1)[0] + ': ' + x[0].msg) : (x || 'Request failed')) }
    return d
}
function toast(m, bad) { const t = $('#toast'); t.textContent = m; t.className = bad ? 'bad show' : 'show'; setTimeout(() => t.className = '', 3500) }
async function act(fn) { try { await fn() } catch (e) { toast(e.message, true) } }
const tbl = (h, rows) => `<div class=tw><table><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan=${h.length} class=muted>Nothing here yet</td></tr>`}</table></div>`;
const badge = s => `<span class="tag ${esc(s)}">${esc(s)}</span>`;
function authTab(m) { mode = m; $('#reg').hidden = m === 'l'; $('#go').textContent = m === 'l' ? 'Login' : 'Create account'; $('#tl').className = m === 'l' ? 'on' : ''; $('#tr').className = m === 'r' ? 'on' : '' }
function submitAuth() {
    act(async () => {
        const email = $('#em').value.trim(), password = $('#pw').value;
        const d = mode === 'l' ? await api('/auth/login', 'POST', { email, password }) : await api('/auth/register', 'POST', { email, password, name: $('#rn').value, role: $('#rr').value, company: $('#rco').value, city: $('#rci').value });
        tok = d.token; LS.set('tok', tok); me = d.user; start()
    })
}
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !$('#auth').hidden) submitAuth() });
function logout() { tok = null; me = null; LS.del('tok'); $('#app').hidden = true; $('#auth').hidden = true; $('#landing').hidden = false }
function showAuth(m) { $('#landing').hidden = true; $('#auth').hidden = false; authTab(m) }
const TABS = {
    buyer: [['dash', 'Dashboard'], ['catalog', 'Catalog'], ['rfqs', 'My RFQs'], ['orders', 'Orders'], ['ai', 'AI Assistant']],
    supplier: [['dash', 'Dashboard'], ['products', 'My Products'], ['inbox', 'RFQ Inbox'], ['orders', 'Orders'], ['ai', 'AI Assistant']],
    admin: [['dash', 'Dashboard'], ['users', 'Users'], ['orders', 'All Orders']]
};
function start() { $('#landing').hidden = true; $('#auth').hidden = true; $('#app').hidden = false; $('#who').textContent = me.name + ' · ' + me.role; go('dash') }
function go(v) { view = v; $('#nav').innerHTML = TABS[me.role].map(([k, l]) => `<button class="${k === v ? 'on' : ''}" onclick="go('${k}')">${l}</button>`).join(''); act(() => V[v]()) }
const tp = (t, q) => { let b = null;[...t].sort((a, c) => a.min_qty - c.min_qty).forEach(x => { if (q >= x.min_qty) b = x.price }); return b };
const tiersText = t => t.map(x => `${x.min_qty}+ units: <b>${money(x.price)}</b>`).join('<br>');
const V = {
    async dash() {
        const d = await api('/dashboard'), t = { supplier: 'Sales', buyer: 'Spending', admin: 'Platform sales' }[me.role];
        $('#main').innerHTML = '<div class=grid>' + Object.entries(d.stats).map(([k, v]) => `<div class="card stat"><b>${['sales', 'spent'].includes(k) ? money(v) : Number(v)}</b><span>${k === 'rfqs' ? 'RFQs sent' : esc(k.replace(/_/g, ' '))}</span></div>`).join('') + `</div><div class=two><div class=card><h3>${t} · last 6 months</h3><p class=muted>Bar value = Rs. total, number = orders</p>${bars(d.monthly)}</div><div class=card><h3>Orders by status</h3>${stat(d.status)}</div></div>`
    },
    async catalog() { $('#main').innerHTML = `<div class=bar><input id=q placeholder="Search products"><input id=cat placeholder="Category"><input id=mp type=number min=0 placeholder="Max unit price"><button class=primary onclick="loadCat()">Search</button></div><div id=list class=grid></div>`; loadCat() },
    async products() {
        const d = await api('/my/products'); $('#main').innerHTML = `<div class=card><h3>Add product</h3><div class=bar><input id=pn placeholder="Name"><input id=pc placeholder="Category"><input id=ps type=number min=0 placeholder="Stock"><input id=pl type=number min=0 placeholder="Low-stock alert at" value=10></div><div class=bar><input id=pd placeholder="Description / specs"><input id=pt placeholder="Bulk prices  qty:price, e.g. 1:25000, 50:23500, 100:22000"><button class=primary onclick="addProd()">Add</button></div></div>` +
            tbl(['Product', 'Category', 'Stock', 'Bulk prices', ''], d.map(p => [esc(p.name), esc(p.category), `<input type=number min=0 id=s${p.id} value=${p.stock} style="width:90px"> <button onclick="setStock(${p.id})">Save</button>${p.stock <= p.low_stock ? ' <span class="tag rejected">low</span>' : ''}`, tiersText(p.tiers), `<button onclick="delProd(${p.id})">Remove</button>`]))
    },
    async rfqs() {
        const d = await api('/rfqs'); $('#main').innerHTML = `<div class=card><h3>New request for quotation</h3><div class=bar><input id=rt placeholder="What do you need? e.g. Portland cement 50kg bags"><input id=rc placeholder="Category (e.g. Cement)"><input id=rq type=number min=1 placeholder="Quantity"></div><div class=bar><input id=rno placeholder="Specs / delivery notes"><button class=primary onclick="newRfq()">Send to suppliers</button></div></div>` +
            tbl(['#', 'Title', 'Category', 'Qty', 'Status', 'Quotes', ''], d.map(x => [x.id, esc(x.title), esc(x.category), x.quantity, badge(x.status), x.quotes, `<button onclick="quotes(${x.id})">Compare</button>`])) + '<div id=qs></div>'
    },
    async inbox() {
        const [d, mine] = await Promise.all([api('/rfqs'), api('/my/products')]);
        $('#main').innerHTML = d.length ? d.map(x => {
            const o = mine.filter(p => p.category.toLowerCase() === x.category.toLowerCase()).map(p => `<option value=${p.id}>${esc(p.name)}</option>`).join('');
            return `<div class=card><h3>${esc(x.title)}</h3><p class=muted>${esc(x.buyer_company)} · ${esc(x.category)} · Qty ${x.quantity}</p><p>${esc(x.notes)}</p>` + (x.quoted ? badge('submitted') : `<div class=bar><select id=qp${x.id}>${o}</select><input id=qu${x.id} type=number min=1 placeholder="Unit price"><input id=qd${x.id} type=number min=1 placeholder="Delivery days"><button class=primary onclick="sendQuote(${x.id})">Submit quote</button></div>`) + '</div>'
        }).join('') : '<p class=muted>No open RFQs in your product categories.</p>'
    },
    async orders() {
        const d = await api('/orders'); const sup = me.role === 'supplier';
        const acts = o => !sup ? '' : ({ pending: [['accepted', 'Accept'], ['rejected', 'Reject']], accepted: [['dispatched', 'Dispatch'], ['rejected', 'Reject']], dispatched: [['completed', 'Complete']] }[o.status] || []).map(([s, l]) => `<button onclick="setStatus(${o.id},'${s}')">${l}</button>`).join(' ');
        $('#main').innerHTML = tbl(['#', 'Product', 'Qty', 'Unit', 'Total', 'Buyer', 'Supplier', 'Status', sup ? 'Action' : ''], d.map(o => [o.id, esc(o.product), o.quantity, money(o.unit_price), money(o.total), esc(o.buyer), esc(o.supplier), badge(o.status), acts(o)]))
    },
    async users() { const d = await api('/admin/users'); $('#main').innerHTML = tbl(['#', 'Name', 'Email', 'Role', 'Company', 'City'], d.map(u => [u.id, esc(u.name), esc(u.email), badge(u.role), esc(u.company), esc(u.city)])) },
    async ai() {
        const opts = me.role === 'buyer' ? [['search', 'Find products'], ['match', 'Match suppliers'], ['recommend', 'Recommend for me'], ['assistant', 'Ask about my orders']] : [['assistant', 'Business assistant']];
        $('#main').innerHTML = `<div class=chatwrap><div class=bar><select id=am>${opts.map(([k, l]) => `<option value=${k}>${l}</option>`).join('')}</select><button onclick="chat=[];renderChat()">Clear chat</button></div><div id=msgs class=msgs></div><div class=bar><input id=amsg maxlength=500 placeholder="${me.role === 'buyer' ? 'e.g. I need 100 business laptops with 16GB RAM and SSD' : 'e.g. Which of my products have low stock?'}" onkeydown="if(event.key==='Enter')ask()"><button class=primary id=ab onclick="ask()">Send</button></div></div>`; renderChat()
    }
};
let chat = [], CP = {};
const bars = r => !r.length ? '<p class=muted>No orders yet</p>' : '<div class=bars>' + r.map(x => `<div class=col title="${esc(x.m)}: ${money(x.total)}"><div class=t><i style="height:${Math.max(3, Math.round(x.total / Math.max(...r.map(y => y.total), 1) * 100))}%"></i></div><b>${x.orders}</b><span>${esc(x.m)}</span></div>`).join('') + '</div>';
const stat = o => { const e = Object.entries(o); if (!e.length) return '<p class=muted>No orders yet</p>'; const t = e.reduce((s, [, n]) => s + Number(n), 0); return e.map(([k, n]) => `<div class=sb><span>${esc(k)}</span><div><i class="${esc(k)}" style="width:${Math.round(n / t * 100)}%"></i></div><b>${n}</b></div>`).join('') };
function renderChat() { const m = $('#msgs'); if (!m) return; m.innerHTML = chat.length ? chat.map(x => `<div class="msg ${x.me ? 'me' : 'bot'}">${x.html}</div>`).join('') : '<p class=muted>Ask about products, suppliers or your orders. Answers come only from real platform data.</p>'; m.scrollTop = m.scrollHeight }
function answerHtml(d) { return esc(d.answer) + (d.products || []).map(p => { CP[p.id] = p.name; return `<div class=mini><b>${esc(p.name)}</b><br><span class=muted>${esc(p.company)} · ${esc(p.city)} · Stock ${p.stock}</span><br>${tiersText(p.tiers)}<p class=reason>${esc(p.reason)}</p><button onclick="goCat(${p.id})">Open in catalog</button></div>` }).join('') + (d.suppliers || []).map(s => `<div class=mini><b>${esc(s.company)}</b> <span class=muted>${esc(s.city)}</span><p class=reason>${esc(s.reason)}</p></div>`).join('') }
function goCat(id) { go('catalog'); setTimeout(() => { $('#q').value = CP[id] || ''; loadCat() }, 200) }
function card(p, reason) {
    P[p.id] = p; const q = Math.min(...p.tiers.map(t => t.min_qty));
    return `<div class=card><h3>${esc(p.name)}</h3><span class=tag>${esc(p.category)}</span><p>${esc(p.description)}</p><p class=muted>${esc(p.company)} · ${esc(p.city)} · Stock ${p.stock}</p><p>${tiersText(p.tiers)}</p>${reason ? `<p class=reason>AI: ${esc(reason)}</p>` : ''}<div class=bar><input type=number min=1 value=${q} id=q${p.id} oninput="calc(${p.id})"><button class=primary onclick="order(${p.id})">Order</button></div><b id=t${p.id}></b></div>`
}
function calc(id) { const q = +$('#q' + id).value, u = tp(P[id].tiers, q); $('#t' + id).textContent = u ? `${money(u)} each · Total ${money(u * q)}` : 'Below minimum order' }
function loadCat() {
    act(async () => {
        const p = new URLSearchParams({ q: $('#q').value, category: $('#cat').value, max_price: $('#mp').value || 0 }); const d = await api('/products?' + p);
        $('#list').innerHTML = d.length ? d.map(x => card(x)).join('') : '<p class=muted>No products found.</p>'; d.forEach(x => calc(x.id))
    })
}
const order = id => act(async () => { await api('/orders', 'POST', { product_id: id, quantity: +$('#q' + id).value }); toast('Order placed'); if (view === 'catalog') loadCat() });
const addProd = () => act(async () => {
    const tiers = $('#pt').value.split(',').map(s => s.trim()).filter(Boolean).map(s => { const [a, b] = s.split(':'); return { min_qty: +a, price: +b } });
    if (!tiers.length || tiers.some(t => !t.min_qty || !t.price)) throw new Error('Bulk prices must look like 1:25000, 50:23500');
    await api('/products', 'POST', { name: $('#pn').value, category: $('#pc').value, description: $('#pd').value, stock: +$('#ps').value || 0, low_stock: +$('#pl').value || 0, tiers }); toast('Product added'); go('products')
});
const setStock = id => act(async () => { await api(`/products/${id}/stock`, 'PATCH', { stock: +$('#s' + id).value }); toast('Stock updated'); go('products') });
const delProd = id => confirm('Remove this product?') && act(async () => { await api('/products/' + id, 'DELETE'); go('products') });
const newRfq = () => act(async () => { await api('/rfqs', 'POST', { title: $('#rt').value, category: $('#rc').value, quantity: +$('#rq').value, notes: $('#rno').value }); toast('RFQ sent'); go('rfqs') });
const sendQuote = id => act(async () => { await api(`/rfqs/${id}/quotations`, 'POST', { product_id: +$('#qp' + id).value, unit_price: +$('#qu' + id).value, delivery_days: +$('#qd' + id).value }); toast('Quotation sent'); go('inbox') });
const quotes = id => act(async () => {
    const d = await api(`/rfqs/${id}/quotations`); const best = d.length ? Math.min(...d.map(x => x.unit_price)) : 0;
    $('#qs').innerHTML = '<h3>Quotations</h3>' + tbl(['Supplier', 'Product', 'Unit price', 'Total', 'Delivery', 'Notes', 'Status', ''], d.map(x => [esc(x.supplier) + ' · ' + esc(x.city), esc(x.product), money(x.unit_price) + (x.unit_price === best ? ' <span class="tag completed">lowest</span>' : ''), money(x.total), x.delivery_days + ' days', esc(x.notes), badge(x.status), x.status === 'submitted' && x.rfq_status === 'open' ? `<button class=primary onclick="accept(${x.id})">Accept &amp; order</button>` : '']))
});
const accept = id => confirm('Place the order with this supplier?') && act(async () => { await api('/orders', 'POST', { quotation_id: id }); toast('Order placed'); go('orders') });
const setStatus = (id, s) => act(async () => { await api(`/orders/${id}/status`, 'PATCH', { status: s }); go('orders') });
const ask = () => act(async () => {
    const t = $('#amsg').value.trim(), m = $('#am').value; if (!t && m !== 'recommend') return;
    chat.push({ me: 1, html: esc(t || 'Recommend products for me') }, { html: '<span class=muted>Thinking...</span>' }); renderChat(); $('#amsg').value = ''; $('#ab').disabled = true;
    try { const d = await api('/ai/chat', 'POST', { mode: m, message: t }); chat.pop(); chat.push({ html: answerHtml(d) }) } catch (e) { chat.pop(); chat.push({ html: '<span class=err>' + esc(e.message) + '</span>' }) }
    renderChat(); if ($('#ab')) $('#ab').disabled = false
});
(async () => { if (!tok) return; try { me = await api('/me'); start() } catch (e) { logout() } })();
