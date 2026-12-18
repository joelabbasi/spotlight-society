const $=s=>document.querySelector(s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=$('#gallery-canvas'), notice=$('#gallery-notice');
const modal=$('#gallery-dialog'), stage=$('#media-stage');
let items=[], selected=0, activeTrigger=null, isGrid=true, busy=false;
const title=item=>item.caption||item.title||cleanTitle(item.name);
const cleanTitle=name=>name.replace(/^Copy of\s+/i,'').replace(/\.(mp4|mov|m4v|webm|jpe?g|png|webp|heic)$/i,'').trim()||name;
function tell(message,error=false){notice.replaceChildren(document.createTextNode(message));notice.hidden=false;if(error){const a=document.createElement('a');a.href='https://drive.google.com/drive/folders/1F3uVoKo2jGskFgXxl0j-wIO-GkjubZyv';a.target='_blank';a.rel='noopener noreferrer';a.textContent=' Open the collection in Drive ↗';notice.append(a);}}
function setMode(grid){
  isGrid=grid;
  document.body.classList.toggle('grid-view',grid);
  $('#grid-mode').setAttribute('aria-pressed',String(grid));
  $('#floating-mode').setAttribute('aria-pressed',String(!grid));
}
$('#grid-mode').onclick=()=>setMode(true);
$('#floating-mode').onclick=()=>setMode(false);
reduced.addEventListener('change',()=>{if(reduced.matches)setMode(true)});
// Drive IDs keep the edit stable across file renames and folder reordering.
const shoots=new Map(Object.entries({
  "1IXEwCzg6qC8jFNrrLkB-K0Jjx23XJUS1": ["Speakers & public events", "In conversation"],
  "1pBxagb6Ein6tc7V5fcenqr_Gx1ezz6-h": ["Speakers & public events", "CAIR Washington banquet"],
  "1kqx8c6Hk4xKJBZUNBQ8odwLU4U3SDzie": ["Speakers & public events", "Football fans"],
  "13eN9GkNY8X7uEFiPA9tT3gMsupM5sTMJ": ["Speakers & public events"],
  "1poXozojey0suFSlnrszxPpoMTaTmIrDI": ["Speakers & public events"],
  "1aqt4KaX9mItdmFRfyKeX4T21vABtPRCg": ["Speakers & public events"],
  "1gCy30O-1kXo7BNldbaoyKOcv3cRkiK-e": ["Speakers & public events"],
  "1H1Q3F67FYOfQ-8zcmNGePUKZPljFCMaa": ["Speakers & public events"],
  "1WjS9EA_kGIrL0I8bIpFliHWNkPP3O8OL": ["Speakers & public events"],
  "1EDE2q2ckiFXTJj6guAsRXcrqikOHlhp2": ["Speakers & public events"],
  "1lySJDOAy57IM3oPKIYlhAkkwdGBvd29E": ["Speakers & public events"],
  "167j_8u6GW3bXZwm9_O1pi--Cv0Iw2UZJ": ["Speakers & public events"],
  "1VvElFUmpZ1Jp0ig2nFDCDW1U55NASD30": ["Speakers & public events"],
  "1UWCkWgd6Jmeo2SrwP1NkTieSXWlP0E6f": ["Speakers & public events"],
  "1mElxe4nQDwe5moaUKLY3ylkr2ePNuHYq": ["Speakers & public events"],
  "1Ng1GYytfAi44vHeHPdkT2NsrchehLSt3": ["Speakers & public events"],
  "16-YIk1kdIV2Zj-9XarDWPVsbiRc-G16P": ["Speakers & public events"],
  "1YK-2Umyn9KCX0GTGdBtIZ8MrWc1lSazV": ["Speakers & public events"],
  "18m6OMJCZlwtGSXSu0hFlmDvJVaJ1uP2d": ["Speakers & public events"],
  "1dpaBFxU3DKAgxR-sLfx72lRgkXh8MGei": ["Speakers & public events"],
  "11S8Ofz3Dg7LmuINvNYD4UuLleT0gEAH4": ["Speakers & public events"],
  "1MoC2jldMnhmEUw9IveGxEN0R7mOyk92y": ["Speakers & public events"],
  "13ebLTDbNFlLHAdhHcZOaq5JjL04VUU_2": ["Speakers & public events"],
  "1jiTmZ1wPx-BePUk6KRtxFgfnOFOGLvJH": ["Speakers & public events"],
  "1zQ6YVwXXkLr2LNTa0a72466EbhAPWghp": ["Speakers & public events"],
  "19-a2_e7KjaIywtHDsjA9X0t73MGy4Yil": ["Speakers & public events"],
  "1_lixmPECOMcmQb9OCggG0n17ynfkLaec": ["Speakers & public events"],
  "1IHJWouDnwqLpzRo38xPYy8XJoJ6FYwzN": ["Speakers & public events"],
  "1AOVD_gTQjuqwPrCcJ64g_TX3gkAqcqHp": ["Speakers & public events"],
  "12_rb8Vrv4KGs-0apbiOShbcEfeaBXRYE": ["Speakers & public events"],
  "1sSNDQm8U7xv0OVqEQMj-e6iAcYLCF4Ws": ["Speakers & public events"],
  "1M3ZTUONeMg4nZ82qEduknZKQxHCcx6Hl": ["Speakers & public events"],
  "1mbVZwFSvXg_FHtQ5pHRG1GSc_w-JiJxS": ["Speakers & public events"],
  "19nJJKJjqg8bSzQY3RNJhG8xAJWqTiBol": ["Speakers & public events"],
  "1TgzuCc0bveH2nZcO1iGaPV71wq4yj-jV": ["Speakers & public events"],
  "1_NdAsBO9wTXf65o7r7zyrfYUpirEi-f6": ["Speakers & public events"],
  "1vZrUtUT0BqJy9NgcvWxci6PE5EZawJgx": ["Speakers & public events"],
  "1QPlwhiliHmoaWh4vCFOyq8Ib1Ud3XwO3": ["Speakers & public events"],
  "1r2ROVWvAGARJ9_S0Gyjunszx6WSqkumn": ["Speakers & public events"],
  "1T2LBvv7uqBQ-jDj1dFMbmDh7ImPg2r6d": ["Speakers & public events"],
  "1Ds6RDuu79zSd7FtSbRfu_L-1T0P7iKyy": ["Speakers & public events"],
  "1ksU0xobd-QiyGJhagVUI5enqVuC_5_CV": ["Speakers & public events"],
  "1NQ5LotSG3IwHQkh3g8f8gMFhg8rXzqj1": ["Speakers & public events"],
  "1dyYlbVNasPcPHECG4Vc7w9naqyrQKYti": ["Speakers & public events"],
  "1OftTlcVMCe2f5xon2gZiYzZIgEABLYrG": ["Speakers & public events"],
  "1bzt7nRXbV-88MKrh0R7cCo7Y4NvtkEz5": ["Speakers & public events"],
  "1bVmnG6x9f1-DGOeVzdonabriIg9XUKRR": ["Speakers & public events"],
  "1fXXeDfsyCaTXq9Mp9HeL4HRU4_0TXm_1": ["Speakers & public events"],
  "1_d8zOntNDR_40dtALvhJpQfOaRbG8NuQ": ["Speakers & public events"],
  "16KKpQq0_j8EcVIG0WJU86h_e08cpYx-2": ["Football & fans"],
  "12fx93V_acBRK9Nx_ruBGFUJtmHmhXNJw": ["Football & fans"],
  "1QXVNB0kBo8lHuCg-xcpDHs3yOeL3co36": ["Football & fans"],
  "1r_WqQdSG1ovTcCVDeUAFhgpic-N27F5v": ["Football & fans"],
  "1Ips2cHqDNv0SZl8OyqJGbrac4Ktz648c": ["Football & fans"],
  "1bKzxCDLJmWhzH3-UnGYSlPjxYHllNMn6": ["Football & fans"],
  "18Xo6ze2EDPGLcdCrRTbJuw_05RXK7bgb": ["Football & fans"],
  "1xwIMibC_MeVByq6SNu9No8l2M2Mda_cA": ["Football & fans"],
  "1PhQ6hwKmztFk8DErV-pKEDjY6T5lANPQ": ["Football & fans"],
  "1ChoH5ev1PON_fd0QgWvWNrz2OwOlaPjC": ["Football & fans"],
  "1ESz8Vm6HQYyRQ6OJcD1kpQIqI2Uw_yVS": ["Football & fans"],
  "1qcP_R1aRutsk-SClZhGPx9lqRB7V40ZV": ["Football & fans"],
  "1mr3XC353k9I1I-2M-AxTaM_daMDZsDeD": ["Football & fans"],
  "18KneoaP1HYfvu5cPdqzAVph1Z5lmSz9G": ["Football & fans"],
  "1OvyuYJRZ5-CCAWpbfrZx97Nn_UM9ND5M": ["Football & fans"],
  "1U0TESugANxDw5LW21acMUij73KqbVFxe": ["Football & fans"],
  "1G5fChc-AvSffcIV1PSXitdY0FJIuA0Ow": ["Community & celebrations"],
  "1KK-Cwbsn4xj_AMNoqOFt5YZl13YwD7Bi": ["Community & celebrations"],
  "10gdEyzY9uPv75lv-bFZW0UBo3zWgUJai": ["Community & celebrations"],
  "17V6UFS-YXMM19y_qYWBY7FdDoJ-_tszd": ["Community & celebrations"],
  "18Bk9A7BCOreZMu0ACqmZq1z8H0B74RZh": ["Community & celebrations"],
  "16y_8A3kS8j-DQ6kVo02quWSXEN-mnvcU": ["Community & celebrations"],
  "1e2Fa4Nqya4tKQWmwJ-1Ip-_FoVn31SJU": ["Community & celebrations"],
  "1_qCobaCXGCzJXI5cCGCHVPBFaRVKeRjg": ["Community & celebrations"],
  "1lw9RaUEx5prFDAXa-ngWBGvLjufMP_Dq": ["Community & celebrations"],
  "1o2I3CrG0FW-R3xmU3LgYDMZWN7G9fHb_": ["Community & celebrations"],
  "1UVvGbl4SVb6yVnnMa4TaRnIj9nIG6Yvb": ["Community & celebrations"],
  "1F5LklSC7JNLjapQoLt61sqGkSyrqNW2c": ["Community & celebrations"],
  "1S9JzZfKjNUlyJCJFyTEItdeQvpFJoRpJ": ["Community & celebrations"],
  "1bjVfp1qDt3b-46KioJir0Ah2tj7lcIm4": ["Community & celebrations"],
  "1aPdS0NN9jvRaj3ywgp_hTgAKi1EFX09E": ["Community & celebrations"],
  "1LNSh1Vj-EOlfOKelMO9I2AT18ZJF7i71": ["Community & celebrations"],
  "1zMutZforwoP_Ro3oNyapQPCS1hbjQRqh": ["Community & celebrations"],
  "1QIM7R0qQ9g2I96ztQ4KJ0MEiFC5mTj_w": ["Community & celebrations"],
  "1SkWuYvakNtLWt9neTk-suFlhG1WuIdK2": ["Community & celebrations"],
  "1XKLMO6yy9iK0fRFZXhsMSv1zzceXuZvO": ["Community & celebrations"],
  "1hFfVARDw3rQ3RSkM4iz6xD3WJJqEJbYZ": ["Community & celebrations"],
  "1Pi4k2iVlisutYFA3f2u2HY2exMyk2mbu": ["Community & celebrations"],
  "1PSaPSQugenKeTDyFEN7h8MPnbCeEtdzZ": ["Community & celebrations"],
  "15uv2OYxo4l1zrJQxvNcKE3f0U4oIiB--": ["Community & celebrations"],
  "1qoQlV6idOjSGsy_vHFVljwglxdBUchC7": ["Community & celebrations"],
  "1eeY8BV68Ylhhb5afLgyk6vEvwftyCxU9": ["Community & celebrations"],
  "1RXlK3GabuZvNJliUacEMB_rN0P29zs4-": ["Community & celebrations"],
  "1-gETICuFqzz5EXaaJFfnNsF0ds9r8wl-": ["Community & celebrations"],
  "1xT5CqSYZrhs6FrVT5NmyTyoVVJhz8T7R": ["Community & celebrations"],
  "1N9buUZU7JuB-oQ7YGMcfBaS0oUZuDAWC": ["Community & celebrations"],
  "1UqZt1GxdH8GHC6o0trw7LKjS5kS7A0A_": ["Community & celebrations"],
  "1E8hGW3USfDjDRYy3q6yFp3EyoTG2bDSH": ["Community & celebrations"],
  "1zowGPupzfF1uub5nKpwIiIfx1IMdvqEB": ["Community & celebrations"],
  "1M0Tssac7_ugcBfNoxpf0f17IwGH9zIg_": ["Community & celebrations"],
  "12eBBPF-5V8Kh36-ppN4bEDDrElU70V5G": ["Community & celebrations"],
  "1aTDJh_2-un-hGM9UZzgiYq-Du_czObZ5": ["Couples & weddings"],
  "14_ylax2eXhmXIcS-Kuatle85bSFYSfxu": ["Couples & weddings"],
  "1JktD4NElq4sC7vjlOeTejuxU9xjIxHhD": ["Couples & weddings"],
  "11yfHhzwF3Gq7VAjX3_wxc43yORkfqXbR": ["Couples & weddings"],
  "1-1wjtvw93VXKIcQo5SI-3a0uEE3Q2hgf": ["Couples & weddings"],
  "1-W-ASU6zNQt6vybfPO4iJWi27ZeZx4ln": ["Couples & weddings"],
  "1EeJMmQ_WGj0qwsXib3NY7t8zKTKCD_8e": ["Couples & weddings"],
  "1LLNf72rLtGOSXG2BJbCoEBxpF9y1fd5I": ["Couples & weddings"],
  "1-ctTvQv1ei6Pr8cdL9OjCcIUKw-OsTBd": ["Couples & weddings"],
  "1qnNJIfL9adRR7tENeXQ5okOYV5dmH7nj": ["Couples & weddings"],
  "1K0pq5X-nFKlQuPj09Mw7wZCOQtfCP0gc": ["Couples & weddings"],
  "1nFxK2qiKGHWw_dHfoUATQOjJxV9Q5pft": ["Portraits & outdoors"],
  "1ZII7xNIBeoyRXrvCEXj42azARiGlUvhZ": ["Portraits & outdoors"],
  "1E0lcLGMNqxXHowVus0dPPOChwJm5vm1p": ["Portraits & outdoors"],
  "1VnSWbTBimmJcJZ6Y3QXszoUki6_OpQUw": ["Portraits & outdoors"],
  "1WYKriZH3TjL1zyh8iKNJ--3jS1Upbwi8": ["Portraits & outdoors"],
  "1A47LMLm7oHDPdQjSC94M0gMq5pPSCYpi": ["Portraits & outdoors"],
  "1tjy1u1lB6RzG6Pf7ZRhynC3ZxNoop6SB": ["Portraits & outdoors"],
  "1p-MkVEtiS39Rf1n_bGiL1BTC7Cu79psm": ["Portraits & outdoors"],
  "158tYxCULLB027ZxU-hhX69gtEN1nL5G0": ["Portraits & outdoors"],
  "1KC-JZlKdMIpbh5323upaS0f2LOUX8y8n": ["Portraits & outdoors"],
  "14B39zijpEMmfTzpHilSVd6sGcis9c7s9": ["Portraits & outdoors"],
  "1XMucJWFFfnCPRphfuyBHWBor1BIB_heN": ["Portraits & outdoors"],
  "1PssfWQlP7P-srVc3n3Bpxm3XolIjQJM0": ["Portraits & outdoors"],
  "1kjaDmYJgy6RRVScz2qq6X0B4CDUuL3BW": ["Portraits & outdoors"],
  "16z47_5zxBS2KmZY0Zdludn7H3E7SVnKq": ["Portraits & outdoors"],
  "145t_e72wxat7CJTKf5edZetrtnHZXPyt": ["Portraits & outdoors"],
  "1wyPiioDUazeXdMw6ojWF0TCqwF8Cgqwc": ["Portraits & outdoors"],
  "1cZuuUfyPQ2fowFc7jM9pK-pL02Z9u177": ["Portraits & outdoors"],
  "1O51xg7lu3QOniEoN76zWCWGMu-x3AmVI": ["Portraits & outdoors"],
  "1osFCSpOa-Edj-Rgfh_BprOa-aasmgO4I": ["Portraits & outdoors"],
  "1eMYLBxInDxQCNcrkrlftOk0PH84CD1PV": ["Food & drink"],
  "1qm7I7-okYU9VYngaR1UlO2ehrS2BBsbM": ["Food & drink"],
  "1QLSvRYb_2CGznSS8tXefRxm2jhKgUDD2": ["Food & drink"],
  "1y3CWk87SlwVUZfjeHDhfJCYo3IKnkrUx": ["Food & drink"],
  "1COUMVYGfFHtlM49KzSQW9GSUJvr4Hk44": ["Food & drink"],
  "1bnO6n0clKND4LbrYUlOgmNyaGBQGjaEZ": ["Food & drink"],
  "1KDGlHQwQJuv4LDCSDcVwFutsCRx33pYn": ["Food & drink"],
  "1yilvP-Y_3PZz1TO6tLJ20ka6Sv6dhbKX": ["Food & drink"],
  "1Y90Hn9AbMHYbTBDXgfUtE8THV0LxccFt": ["Food & drink"],
  "1GiOwlq76DEP5KtbdgYfd7zrNn1RJmjCG": ["Food & drink"],
  "1s3D5uhRS7OM0u91qqpMhhmORoT__vLEu": ["Food & drink"],
  "1TP4IOZBROoggW-4LKWSSJ9Yh-bOiliF-": ["Food & drink"],
  "1dXoTCtxLIrr5iWKzH2dmd9nDIwNVA7Qi": ["Music & nightlife"],
  "1piBRWrWcu2W2J_Xn0uCe04uC271EokJa": ["Music & nightlife"],
  "1v3puKkdDK_PWAi378UplRbLZfncXhzd6": ["Music & nightlife"],
  "1QWCf_zerwspCtAL0g3dAOyVmVbUEaotp": ["Music & nightlife"],
  "1JbuDNZw4ziDzxWWuJ1s6JBbqS3Vl-5-g": ["Music & nightlife"],
  "1OHjSmk8gTUbomGsaFsTpynIr3GHnG5rQ": ["Music & nightlife"],
  "15GavK68lUK0NTULbz_CezeLmgqA85UAD": ["Music & nightlife"],
  "11IOZIorZH5iNmK2aANqc5AFagiDj_bSW": ["Music & nightlife"],
  "1ML4CuMDlcrp4xDzUWq3sj08jXpRnOPTW": ["Music & nightlife"],
  "1yk6goqW_ObYCEWr9PytMEDWEsm60nQ4Q": ["Music & nightlife"],
  "1ji6HFBh57BB8KQwiUQnv2GZNpSyLA3Da": ["Music & nightlife"],
  "1US-PlaF3rgw5jq6pmc2zfH218vREFfYa": ["Music & nightlife"],
  "1LZAhaIqZPKcmI_Yn9SaeKty9Legf4f9ST2iiKe6UKPM": ["Music & nightlife"],
  "1xccyzSgBFtDPO8d1mYiTlmddt_Gcky8o": ["Music & nightlife"],
  "1PSCg5XdemWxraTtVCnBso26Fe3fbUPj_": ["Music & nightlife"],
  "1FqXimoWaSSA_ptIeyxa7BLNq7JqJoruI": ["Music & nightlife"],
  "17CGO94k7tJp9anjq8DfiyQYbQA86Nt9f": ["Music & nightlife"],
  "1oNjXCtQznMkvCLWdfZhpv2lCw-jU_4QR": ["Music & nightlife"],
  "1rmxFSN33_2OXaIbgFip4hjlTvn1ROkTm": ["Music & nightlife"],
  "1ObmyvGFk6Qpb7PSVO31Gasu4nvqcQm6n": ["Music & nightlife"],
  "1iIiBCLjRx24laaLCl5oQOlP1htA9Q1EL": ["Music & nightlife"]
}));
const sections=['Featured',...new Set([...shoots.values()].map(([section])=>section)),'New work'];
const leads=[...shoots.keys()].filter(id=>shoots.get(id)[1]);

function reconcile(incoming){
  const pending=new Map(incoming.map(item=>[item.id,item]));
  const retained=[];
  for(const item of items){
    if(pending.has(item.id)){
      retained.push(pending.get(item.id));
      pending.delete(item.id);
    }
  }
  const additions=[...pending.values()];
  for(let i=additions.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [additions[i],additions[j]]=[additions[j],additions[i]];
  }
  const ordered=retained.concat(additions).map(item=>{
    const [section,caption]=shoots.get(item.id)||['New work'];
    return {...item,section:caption?'Featured':section,caption};
  });
  return ordered.sort((a,b)=>{
    const diff=sections.indexOf(a.section)-sections.indexOf(b.section);
    return diff || (a.caption && b.caption ? leads.indexOf(a.id)-leads.indexOf(b.id) : 0);
  });
}
// Reserve the right space before lazy images finish loading. New uploads self-correct on load.
const portraitIds = new Set([
  "1aTDJh_2-un-hGM9UZzgiYq-Du_czObZ5",
  "14_ylax2eXhmXIcS-Kuatle85bSFYSfxu",
  "1COUMVYGfFHtlM49KzSQW9GSUJvr4Hk44",
  "1bnO6n0clKND4LbrYUlOgmNyaGBQGjaEZ",
  "1KDGlHQwQJuv4LDCSDcVwFutsCRx33pYn",
  "1yilvP-Y_3PZz1TO6tLJ20ka6Sv6dhbKX",
  "1nFxK2qiKGHWw_dHfoUATQOjJxV9Q5pft",
  "1G5fChc-AvSffcIV1PSXitdY0FJIuA0Ow",
  "1piBRWrWcu2W2J_Xn0uCe04uC271EokJa",
  "1-1wjtvw93VXKIcQo5SI-3a0uEE3Q2hgf",
  "1-W-ASU6zNQt6vybfPO4iJWi27ZeZx4ln",
  "1LLNf72rLtGOSXG2BJbCoEBxpF9y1fd5I",
  "1-ctTvQv1ei6Pr8cdL9OjCcIUKw-OsTBd",
  "1qnNJIfL9adRR7tENeXQ5okOYV5dmH7nj",
  "13ebLTDbNFlLHAdhHcZOaq5JjL04VUU_2",
  "1ZII7xNIBeoyRXrvCEXj42azARiGlUvhZ",
  "1E0lcLGMNqxXHowVus0dPPOChwJm5vm1p",
  "1WYKriZH3TjL1zyh8iKNJ--3jS1Upbwi8",
  "1A47LMLm7oHDPdQjSC94M0gMq5pPSCYpi",
  "1tjy1u1lB6RzG6Pf7ZRhynC3ZxNoop6SB",
  "1p-MkVEtiS39Rf1n_bGiL1BTC7Cu79psm",
  "1AOVD_gTQjuqwPrCcJ64g_TX3gkAqcqHp",
  "1M3ZTUONeMg4nZ82qEduknZKQxHCcx6Hl",
  "1KC-JZlKdMIpbh5323upaS0f2LOUX8y8n",
  "1kqx8c6Hk4xKJBZUNBQ8odwLU4U3SDzie",
  "1XMucJWFFfnCPRphfuyBHWBor1BIB_heN",
  "1PssfWQlP7P-srVc3n3Bpxm3XolIjQJM0",
  "1ESz8Vm6HQYyRQ6OJcD1kpQIqI2Uw_yVS",
  "1qcP_R1aRutsk-SClZhGPx9lqRB7V40ZV",
  "1mr3XC353k9I1I-2M-AxTaM_daMDZsDeD",
  "1JbuDNZw4ziDzxWWuJ1s6JBbqS3Vl-5-g",
  "18KneoaP1HYfvu5cPdqzAVph1Z5lmSz9G",
  "16z47_5zxBS2KmZY0Zdludn7H3E7SVnKq",
  "145t_e72wxat7CJTKf5edZetrtnHZXPyt",
  "1O51xg7lu3QOniEoN76zWCWGMu-x3AmVI",
  "1U0TESugANxDw5LW21acMUij73KqbVFxe",
  "1UqZt1GxdH8GHC6o0trw7LKjS5kS7A0A_",
  "1US-PlaF3rgw5jq6pmc2zfH218vREFfYa",
  "1PSCg5XdemWxraTtVCnBso26Fe3fbUPj_",
  "1FqXimoWaSSA_ptIeyxa7BLNq7JqJoruI",
  "1ObmyvGFk6Qpb7PSVO31Gasu4nvqcQm6n",
  "1s3D5uhRS7OM0u91qqpMhhmORoT__vLEu"
]);
function render(){
  const fragment=document.createDocumentFragment();
  let group;
  items.forEach((item,index)=>{
    if(index===0 || items[index-1].section!==item.section){
      const heading=document.createElement('h2');
      heading.textContent=item.section;
      group=document.createElement('div');
      group.className='shoot';
      fragment.append(heading,group);
    }
    const card=document.createElement('figure');
    card.className=item.kind==='video'?'gallery-card':'gallery-card photo';
    const link=document.createElement('a');link.href=item.url;link.setAttribute('aria-label',`Open ${item.kind==='video'?'film':'photograph'}: ${title(item)}`);
    const img=document.createElement('img');
    const vertical=portraitIds.has(item.id);
    img.width=vertical?600:900;
    img.height=vertical?900:600;
    card.style.setProperty('--aspect',img.width/img.height);
    img.onload=()=>{
      card.style.setProperty('--aspect',img.naturalWidth/img.naturalHeight);
      if(img.naturalHeight>img.naturalWidth)portraitIds.add(item.id);
      else portraitIds.delete(item.id);
    };
    img.alt=title(item);
    img.loading=index<12?'eager':'lazy';
    img.draggable=false;
    img.addEventListener('error',()=>card.classList.add('poster-error'));
    img.src=item.thumbnail;
    link.append(img);
    const icon=document.createElement('span');icon.className='gallery-play';icon.textContent=item.kind==='video'?'▶':'↗';icon.setAttribute('aria-hidden','true');link.append(icon);
    link.addEventListener('click',e=>{if(!modal.showModal)return;e.preventDefault();openMedia(index,link);});
    card.append(link);
    if(item.caption){
      const label=document.createElement('figcaption');
      label.textContent=item.caption;
      card.append(label);
    }
    group.append(card);
  });
  canvas.replaceChildren(fragment);
}
async function refresh(){
  if(busy||modal.open)return;busy=true;$('#refresh-gallery').disabled=true;
  try{
    const res=await fetch('/api/gallery',{cache:'no-store'});const data=await res.json();if(!res.ok||!Array.isArray(data.items))throw new Error(data.error||'Gallery unavailable.');
    if(modal.open)return;
    const next=reconcile(data.items);
    if(JSON.stringify(items)!==JSON.stringify(next)){
      items=next;
      render();
    }
    if(!items.length)tell('New work is on its way. This collection is empty for now.',true);else if(data.stale)tell('Showing the last available collection. Reconnecting to Drive…');else notice.hidden=true;
    const films=items.filter(i=>i.kind==='video').length,photos=items.length-films;
    $('#gallery-status').textContent=`${films?`${films} film${films===1?'':'s'}`:''}${films&&photos?' · ':''}${photos?`${photos} photo${photos===1?'':'s'}`:''}${data.stale?' · Offline copy':' · Updated from Drive'}`;
  }catch{
    tell(items.length?'The latest update is unavailable. Showing the last loaded collection.':'The collection could not load right now. Please retry.',true);
    $('#gallery-status').textContent=items.length?'Last loaded collection':'Connection unavailable';
  }finally{busy=false;$('#refresh-gallery').disabled=false;}
}
$('#refresh-gallery').addEventListener('click',refresh);
// Live reads on entry and while the page remains in use. No fixed media snapshot.
setInterval(()=>{if(!document.hidden&&!modal.open)refresh();},300_000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
function resetZoom(){stage.classList.remove('zoomed');$('#zoom-media').textContent='Zoom +';$('#zoom-media').setAttribute('aria-pressed','false');}
function showMedia(index){
  if(!items.length)return;selected=(index+items.length)%items.length;const item=items[selected];resetZoom();stage.replaceChildren();$('#media-title').textContent=title(item);$('#drive-original').href=item.url;$('#media-count').textContent=`${selected+1} / ${items.length}`;$('#zoom-media').hidden=item.kind==='video';
  if(item.kind==='video'){
    const iframe=document.createElement('iframe');iframe.src=`https://drive.google.com/file/d/${encodeURIComponent(item.id)}/preview`;iframe.title=title(item);iframe.allow='autoplay; fullscreen';iframe.allowFullscreen=true;stage.append(iframe);
  }else{
    const img=document.createElement('img');img.src=`${item.thumbnail}&large=1`;img.alt=title(item);img.addEventListener('click',toggleZoom);img.addEventListener('error',()=>{const p=document.createElement('p');p.className='media-placeholder';p.textContent='This photograph could not be loaded.';const a=document.createElement('a');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open the original in Drive ↗';p.append(a);stage.replaceChildren(p);});stage.append(img);
  }
}
function toggleZoom(){const zoomed=stage.classList.toggle('zoomed');$('#zoom-media').textContent=zoomed?'Fit −':'Zoom +';$('#zoom-media').setAttribute('aria-pressed',String(zoomed));}
function openMedia(index,trigger){activeTrigger=trigger;showMedia(index);modal.showModal();document.body.classList.add('locked');$('#close-media').focus();}
$('#zoom-media').addEventListener('click',toggleZoom);$('#close-media').addEventListener('click',()=>modal.close());$('#previous-media').addEventListener('click',()=>showMedia(selected-1));$('#next-media').addEventListener('click',()=>showMedia(selected+1));
modal.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();showMedia(selected+1);}if(e.key==='ArrowLeft'){e.preventDefault();showMedia(selected-1);}});
modal.addEventListener('close',()=>{stage.replaceChildren();document.body.classList.remove('locked');activeTrigger?.focus();});
setMode(isGrid);refresh();
