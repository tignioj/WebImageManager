// directives/lazyLoad.js
export const lazyLoad = {
    mounted(el, binding) {
        // 1. 保存真实的图片地址到 data-src 属性
        el.setAttribute('data-src', binding.value);
        // 2. 先将图片源设置为空或一个占位图
        el.src = '';

        // 配置 Intersection Observer
        const options = {
            root: null, // 相对于视口进行观察
            rootMargin: '0px',
            threshold: 0.1 // 当图片10%进入视口时触发加载
        };

        const observer = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                // 3. 当图片进入视口
                if (entry.isIntersecting) {
                    const img = entry.target;
                    const src = img.getAttribute('data-src');

                    if (src) {
                        // 4. 创建新的Image对象进行加载，以便监听加载成功与失败
                        const loadImg = new Image();
                        loadImg.src = src;
                        loadImg.onload = () => {
                            // 加载成功，将真实地址赋给src
                            img.src = src;
                            img.classList.add('loaded'); // 添加加载成功类名，可用于淡入动画
                        }
                        loadImg.onerror = () => {
                            // 加载失败，可以设置一个错误占位图
                            img.src = '/path/to/error-image.png';
                            console.error(`Image failed to load: ${src}`);
                        }

                        // 5. 停止观察这张图片
                        observer.unobserve(el);
                    }
                }
            });
        }, options);

        // 开始观察这个图片元素
        observer.observe(el);

        // 将观察者实例保存在元素上，以便在组件卸载时断开连接
        el._lazyLoadObserver = observer;
    },
    // 当元素被卸载时，断开观察者以释放资源
    unmounted(el) {
        if (el._lazyLoadObserver) {
            el._lazyLoadObserver.disconnect();
        }
    }
};