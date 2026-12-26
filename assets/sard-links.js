/* Trial: adds a «سرد بالصوت» link next to every lawh test button. Remove: delete this file and its <script> line in lawh.html and review.html. */
(function(){
  function add(){
    document.querySelectorAll('a[href^="/test.html?"]:not([data-sd])').forEach(function(a){
      a.dataset.sd=1;
      var q=new URLSearchParams(a.getAttribute('href').split('?')[1]);
      if(!q.get('from')) return;
      var l=document.createElement('a'); l.className='btn btn-ghost btn-small';
      l.href='/sard.html?n='+q.get('n')+'&from='+q.get('from')+'&to='+q.get('to');
      l.textContent='🎤 سرد بالصوت'; a.after(' ',l);
    });
  }
  new MutationObserver(add).observe(document.body,{childList:true,subtree:true}); add();
})();
