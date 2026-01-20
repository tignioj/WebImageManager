import './assets/main.css'

import { library } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
// 2. 导入你需要使用的特定图标，例如 faUndo
import {
    faUndo,
    faRedo,
    faSearchPlus,
    faRefresh,
    faSearchMinus,
    faCloudUploadAlt, faFileImage, faTrash, faEdit
} from '@fortawesome/free-solid-svg-icons'
// 3. 将图标添加到库中
library.add(faUndo, faRedo, faSearchPlus, faSearchMinus,faRefresh,
    faCloudUploadAlt, faFileImage,faRedo, faTrash, faEdit)

// 导入懒加载指令
import { createApp } from 'vue'
import App from './App.vue'
const app = createApp(App)
app.component('font-awesome-icon', FontAwesomeIcon)
// 全局注册指令
// import { lazyLoad } from './directives/lazyLoad';
// app.directive('lazy-load', lazyLoad);
app.mount('#app')
