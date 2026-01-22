<template>
  <div class="image-manager">
    <div class="container">
      <header>
        <h1>图片管理器</h1>
        <p class="subtitle">上传、裁剪和管理您的图片</p>
      </header>

      <div class="main-content">
        <div class="toolbar">
          <button class="btn btn-primary upload-btn" @click="openUploadModal" :disabled="isUploading || isImageIndexUpdating">
            <span>+</span> 上传图片
          </button>
          <button class="btn btn-primary rebuild-btn" @click="updateImageIndex" :disabled="isUploading || isImageIndexUpdating">
            <span>#</span> {{ isImageIndexUpdating ? '请稍后...' : '重建索引' }}
          </button>
          <button class="btn btn-primary delete-all-btn" @click="deleteAllImage" :disabled="isUploading || isImageIndexUpdating">
            <span>*</span> 删除所有
          </button>


          <div class="search-box">
            <span class="search-icon">🔍</span>
            <input type="text" v-model="searchQuery" placeholder="搜索图片名称...">
          </div>
        </div>

        <div v-if="loading" class="loading">
          <div class="spinner"></div>
          <span>加载中...</span>
        </div>

        <div v-else-if="filteredImages.length === 0" class="empty-state">
          <div class="empty-state-icon">🖼️</div>
          <div class="empty-state-text">暂无图片</div>
          <div class="empty-state-subtext">点击"上传图片"按钮添加您的第一张图片</div>
        </div>

        <div v-else class="gallery">
          <div v-for="image in filteredImages" :key="image.id" class="image-card">
            <div class="image-container">
<!--              <img :src="image.url" alt="img.name">-->
              <img v-lazy-load="image.url" :alt="image.name" class="lazy-image">
            </div>
            <div class="image-info">
              <a class="image-name" :href="image.url" target="_blank"> {{image.name}} </a>
<!--              <div class="image-name">{{ image.name }}</div>-->
              <div class="image-size">{{ image.size }}</div>
            </div>
            <button class="delete-btn" @click="deleteImage(image.id)" :disabled="isUploading || isImageIndexUpdating">×</button>
          </div>
        </div>

      </div>
    </div>

    <!-- 上传模态框 -->
    <div v-if="showUploadModal" class="modal-overlay">
      <div class="modal-content">
        <div class="modal-header">
          <h2 class="modal-title">上传图片</h2>
          <button class="close-btn" @click="closeUploadModal">×</button>
        </div>

        <div class="modal-body">
          <!-- 上传模式选择 -->
          <div class="upload-mode-selector">
            <button class="mode-btn" :class="{ active: uploadMode === 'multi' }"
                    @click="uploadMode = 'multi'">
              多图上传
            </button>
            <button class="mode-btn" :class="{ active: uploadMode === 'single' }"
                    @click="uploadMode = 'single'; resetEdit()">
              单图编辑上传
            </button>
          </div>

          <!-- 多图上传模式 -->
          <div v-if="uploadMode === 'multi'" class="multi-upload-mode">
            <div class="multi-upload-area"
                 @click="triggerFileInput"
                 @drop.prevent="onDrop"
                 @dragover.prevent="dragover = true"
                 @dragleave="dragover = false"
                 :class="{ 'dragover': dragover }">
              <div class="upload-icon">
                <font-awesome-icon icon="cloud-upload-alt"></font-awesome-icon>
              </div>
              <h3>拖放文件到此处</h3>
              <p>或点击选择多个文件</p>
              <p class="file-type-hint">支持格式：JPG,单个文件不超过20MB</p>
            </div>

            <input type="file" id="multiFileInput" multiple accept=".jpg, .jpeg"
                   @change="onFileSelected" style="display: none;">

            <div class="file-list" v-if="uploadFiles.length > 0">
              <h3>已选择 {{ uploadFiles.length }} 个文件</h3>
              <div v-for="(file, index) in uploadFiles" :key="index" class="file-item">
                <div class="file-icon">
                  <font-awesome-icon icon="fa-file-image"/>
                </div>

                <div class="file-info">
                  <div class="file-name">{{ file.name }}</div>
                  <div class="file-size">{{ formatFileSize(file.size) }}</div>
                  <div class="upload-status" :class="file.status">
                    {{ getStatusText(file) }}
                  </div>
                </div>

                <div class="file-actions">
                  <button
                      v-if="file.status === 'error'"
                      class="action-btn"
                      @click="retryUpload(file)"
                      title="重新上传"
                  >
                    <font-awesome-icon icon="fa-redo"></font-awesome-icon>
                  </button>
                  <button
                      class="action-btn delete-btn"
                      @click="removeFile(index)"
                      title="删除文件"
                  >
                    <font-awesome-icon icon="fa-trash"/>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 单图编辑模式 -->
          <div v-else class="single-edit-mode">
            <div v-if="!editImage.url" class="edit-upload-area" @click="triggerSingleFileInput">
              <div class="upload-icon">
                <font-awesome-icon icon="fa-edit"></font-awesome-icon>
              </div>
              <h3>选择图片进行编辑</h3>
              <p>点击选择单张图片进行编辑调整</p>
            </div>

            <div v-else class="image-editor">
              <div class="image-preview-container">
                <div class="cropper-container">
<!--                  <img :src="editImage.url" alt="编辑图片"-->
<!--                       :style="{-->
<!--                           transform: `rotate(${editImage.rotation}deg) scale(${editImage.zoom})`,-->
<!--                           maxWidth: '100%',-->
<!--                           maxHeight: '400px',-->
<!--                           transition: 'transform 0.3s'-->
<!--                         }">-->
                  <vue-cropper
                      ref="cropperRef"
                      :img="editImage.url"
                      @realTime="realTime"
                      :outputSize="1"
                      :canScale="true"
                      :outputType="'jpeg'"
                      :autoCrop="true"
                      :autoCropWidth="240"
                      :high="false"
                      :autoCropHeight="240"
                      :fixed="true"
                      :fixed-box="true"
                      :fixedNumber="[1, 1]"
                      :centerBox="true"
                      limitMinSize="200"
                      :infoTrue="true"
                      :fixedBox="true"
                  ></vue-cropper>
                </div>
              </div>

<!--              <div class="edit-preview">-->
<!--                <div class="preview-title">预览</div>-->
<!--                <div class="preview-image">-->
<!--                  <div :style="previews.div">-->
<!--                    <img :src="previews.url"  alt="edit img" :style="previews.img"/>-->
<!--                  </div>-->
<!--                </div>-->
<!--              </div>-->
              <div class="show-preview" :style="{'width': previews.w + 'px', 'height': previews.h + 'px',  'overflow': 'hidden', 'margin': '5px'}">
                <div :style="previews.div">
                  <img :src="previews.url" :style="previews.img" alt="preview">
                </div>
              </div>
            </div>

            <input type="file" id="singleFileInput" accept=".jpg, .jpeg"
                   @change="onSingleFileSelected" style="display: none;">

          </div>

          <div class="modal-actions">
            <button v-if="uploadMode === 'single' && editImage.url"
                    class="btn btn-secondary" @click="resetEdit">
              重新选择
            </button>
            <button v-else class="btn btn-secondary" @click="resetFiles">
              清空列表
            </button>

            <button v-if="uploadMode === 'single'" class="btn btn-primary"
                    @click="uploadEditedImage"
                    :disabled="!editImage.url || isUploading">
              {{ isUploading ? '上传中...' : '上传编辑后的图片' }}
            </button>
            <div v-else>
              <button class="btn btn-primary"
                      @click="uploadAllImages(false)"
                      :disabled="isUploading || uploadFiles.length === 0">
                {{ isUploading ? '上传中...' : `上传 ${uploadFiles.length} 个文件(不压缩)` }}
              </button>
              <button class="btn btn-primary"
                      @click="uploadAllImages(true)"
                      :disabled="isUploading || uploadFiles.length === 0">
                {{ isUploading ? '上传中...' : `上传 ${uploadFiles.length} 个文件(压缩240*240)` }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, nextTick } from 'vue'
import { VueCropper } from 'vue-cropper'
import 'vue-cropper/dist/index.css'
import 'element-plus/dist/index.css'
import {normalizeFileName} from "@/utils/filename_utils.js";
import {ElButton, ElDialog, ElImage} from "element-plus";
import {FontAwesomeIcon} from "@fortawesome/vue-fontawesome";
// ImageManager.vue 的 script 部分
import { lazyLoad } from '@/directives/lazyLoad'; // 根据你的路径调整

export default {
  name: 'ImageManager',
  components: {
    FontAwesomeIcon,
    VueCropper,
    ElButton,
    ElDialog,
    ElImage,
  },
  directives: {
    'lazy-load': lazyLoad,
  },
  setup() {
    // 响应式数据
    const images = ref([]);
    const loading = ref(true);
    const searchQuery = ref('');
    const showUploadModal = ref(false);
    const isUploading = ref(false);
    const isImageIndexUpdating = ref(false);
    const uploadMode = ref('multi'); // 'multi' 或 'single'
    const dragover = ref(false);
    const uploadFiles = ref([]);
    const previews = ref({});
    const cropperRef = ref(null)

    // 图片编辑相关数据
    const editImage = ref({
      url: '',
      file: null,
      rotation: 0,
      zoom: 1
    });

    // 模拟API URL
    // const apiUrl = 'http://192.168.32.116:81/api/image';
    // const imgUrl = 'http://192.168.32.116:81/image';
    // 部署
    const apiUrl = '/api/image';
    const imgUrl = '/image';

    // 计算属性
    const filteredImages = computed(() => {
      if (!searchQuery.value) {
        return images.value;
      }

      const query = searchQuery.value.toLowerCase();
      return images.value.filter(image =>
          image.name.toLowerCase().includes(query)
      );
    });

    // 方法
    const realTime = (data) => {
      previews.value = data
    }
    const updateImageIndex = async ()=> {
      isImageIndexUpdating.value = true
      // 模拟上传延迟
      await fetch(`${apiUrl}/update_index`, {})
      isImageIndexUpdating.value = false
      alert("更新索引成功")
    }
    const fetchImages = async () => {
      try {
        // 模拟API调用
        const response = await fetch(apiUrl + '/list');
        const data = await response.json();

        images.value = data.map(item => ({
          id: item,
          name: `${item}`,
          // url: `${apiUrl}/get?filename=${item}`,
          url: `${imgUrl}/${item}`,
          size: '240×240'
        }));

        loading.value = false;
      } catch (error) {
        console.error('获取图片失败:', error);
        // 使用模拟数据
        images.value = [
          { id: 1, name: '示例图片1.jpg', url: 'https://picsum.photos/300/200', size: '300×200' },
          { id: 2, name: '示例图片2.jpg', url: 'https://picsum.photos/300/201', size: '300×200' },
          { id: 3, name: '示例图片3.jpg', url: 'https://picsum.photos/300/202', size: '300×200' }
        ];
        loading.value = false;
      }
    };

    const openUploadModal = () => {
      showUploadModal.value = true;
    };

    const closeUploadModal = () => {
      showUploadModal.value = false;
      resetFiles();
      resetEdit();
      isUploading.value = false;
    };

    const triggerFileInput = () => {
      document.getElementById('multiFileInput').click();
    };

    const triggerSingleFileInput = () => {
      document.getElementById('singleFileInput').click();
    };

    const onFileSelected = (event) => {
      const selectedFiles = Array.from(event.target.files);
      addFiles(selectedFiles);
      event.target.value = '';
    };

    const onSingleFileSelected = (event) => {
      const file = event.target.files[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        alert('请选择图片文件');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        editImage.value = {
          url: e.target.result,
          file: file,
          rotation: 0,
          zoom: 1
        };
      };
      reader.readAsDataURL(file);
      event.target.value = '';
      // 确保cropper组件已加载
      nextTick(() => {
        if (cropperRef.value) {
          console.log("cropperRef", cropperRef.value);
          cropperRef.value.startCrop()
        }
      })
    };

    const onDrop = (event) => {
      dragover.value = false;
      const droppedFiles = Array.from(event.dataTransfer.files);
      addFiles(droppedFiles);
    };
    // 专用的图片压缩函数
    const compressImage = (file, targetWidth = 240, targetHeight = 240, quality = 0.75) => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function (e) {
          const img = new Image();
          img.onload = function () {
            // 创建Canvas元素
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            // 设置Canvas尺寸为目标分辨率
            canvas.width = targetWidth;
            canvas.height = targetHeight;

            // 在Canvas上绘制图片，进行缩放
            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

            // 关键修改：指定输出格式为 'image/jpeg'
            canvas.toBlob(
                (blob) => {
                  if (blob) {
                    // 创建一个新的File对象，注意此处文件名后缀可统一改为.jpg
                    const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, ".jpg"), { // 可选：统一文件名后缀
                      type: 'image/jpeg', // 明确指定MIME类型为JPEG
                      lastModified: Date.now()
                    });
                    resolve(compressedFile);
                  } else {
                    reject(new Error('图片压缩失败'));
                  }
                },
                'image/jpeg', // 指定输出格式为JPEG
                quality // 指定压缩质量，此参数对JPEG有效
            );
          };
          img.onerror = () => reject(new Error('图片加载失败'));
          img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error('文件读取失败'));
        reader.readAsDataURL(file);
      });
    };
    const compressImageWithLetterbox = (file, targetWidth = 240, targetHeight = 240, quality = 0.75, fillColor = '#000000') => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function (e) {
          const img = new Image();
          img.onload = function () {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            // 设置画布大小为目标尺寸
            canvas.width = targetWidth;
            canvas.height = targetHeight;

            // 计算保持宽高比的缩放尺寸
            const scale = Math.min(targetWidth / img.width, targetHeight / img.height);
            const scaledWidth = Math.floor(img.width * scale);
            const scaledHeight = Math.floor(img.height * scale);

            // 计算图片在画布上的居中位置
            const x = Math.floor((targetWidth - scaledWidth) / 2);
            const y = Math.floor((targetHeight - scaledHeight) / 2);

            // 先用指定颜色填充整个画布（作为黑边）
            ctx.fillStyle = fillColor;
            ctx.fillRect(0, 0, targetWidth, targetHeight);

            // 绘制缩放后的图片（居中绘制）
            ctx.drawImage(img, x, y, scaledWidth, scaledHeight);

            // 转换为JPEG格式（指定质量）
            canvas.toBlob(
                (blob) => {
                  if (blob) {
                    const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, ".jpg"), {
                      type: 'image/jpeg',
                      lastModified: Date.now()
                    });
                    resolve(compressedFile);
                  } else {
                    reject(new Error('图片压缩失败'));
                  }
                },
                'image/jpeg',
                quality
            );
          };
          img.onerror = () => reject(new Error('图片加载失败'));
          img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error('文件读取失败'));
        reader.readAsDataURL(file);
      });
    };

// 修改后的addFiles函数（异步）
//     const addFiles = async (newFiles) => {
//       // 过滤非图片文件
//       const imageFiles = newFiles.filter(file => file.type.startsWith('image/'));
//
//       if (imageFiles.length === 0) {
//         alert('请选择图片文件');
//         return;
//       }
//
//       // 检查文件大小
//       const validFiles = imageFiles.filter(file => {
//         if (file.size > 2 * 1024 * 1024) {
//           alert(`文件 ${file.name} 超过2MB限制，已跳过`);
//           return false;
//         }
//         return true;
//       });
//
//       // 遍历每个文件，进行压缩后添加到列表
//       for (const file of validFiles) {
//         try {
//           // 等待压缩完成
//           const compressedFile = await compressImage(file, 240, 240, 0.7);
//
//           // 将压缩后的文件添加到上传列表
//           uploadFiles.value.push({
//             file: compressedFile, // 这里替换为压缩后的文件
//             name: file.name,
//             size: compressedFile.size, // 更新为压缩后的大小
//             status: 'pending'
//           });
//         } catch (error) {
//           console.error(`文件 ${file.name} 压缩失败:`, error);
//           // 即使压缩失败，也可以选择将原文件加入列表
//           uploadFiles.value.push({
//             file: file,
//             name: file.name,
//             size: file.size,
//             status: 'error',
//             errorMsg: '压缩失败'
//           });
//         }
//       }
//     };
//
//     不压缩
    const addFiles = (newFiles) => {
      // 过滤非图片文件
      const imageFiles = newFiles.filter(file => file.type.startsWith('image/'));

      if (imageFiles.length === 0) {
        alert('请选择图片文件');
        return;
      }

      // 检查文件大小
      const validFiles = imageFiles.filter(file => {
        if (file.size > 20 * 1024 * 1024) {
          alert(`文件 ${file.name} 超过20MB限制，已跳过`);
          return false;
        }
        return true;
      });

      // 添加到上传列表
      validFiles.forEach(file => {
        uploadFiles.value.push({
          file: file,
          name: file.name,
          size: file.size,
          status: 'pending' // pending, uploading, success, error
        });
      });
    };

    const removeFile = (index) => {
      uploadFiles.value.splice(index, 1);
    };

    const resetFiles = () => {
      uploadFiles.value = [];
    };

    const resetEdit = () => {
      editImage.value = {
        url: '',
        file: null,
        rotation: 0,
        zoom: 1
      };
    };

    const formatFileSize = (bytes) => {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const getStatusText = (file) => {
      switch (file.status) {
        case 'pending': return '等待上传';
        case 'uploading': return '上传中...';
        case 'success': return '上传成功';
        case 'error': return '上传失败';
        default: return '';
      }
    };

    const retryUpload = (file) => {
      const index = uploadFiles.value.indexOf(file);
      if (index !== -1) {
        uploadFiles.value[index].status = 'pending';
      }
    };



    const uploadSingleFile = async (fileItem, index, compress = false) => {
      if (uploadFiles.value[index]) {
        uploadFiles.value[index].status = 'uploading';
      }

      try {
        // 模拟上传延迟
        // await new Promise(resolve => setTimeout(resolve, 1000));

        // 创建FormData并上传
        const formData = new FormData();
        if(compress) {
          try {
            const compressedFile = await compressImageWithLetterbox(fileItem.file, 240,240, 0.75)
            formData.append('image', compressedFile);
          } catch (error) {
            console.error(`文件 ${fileItem.file.name} 压缩失败:`, error);
          }
        } else {
          formData.append('image', fileItem.file);
        }

        const response = await fetch(`${apiUrl}/upload`, {
          method: 'POST',
          body: formData
        });

        if (!response.ok) throw new Error('上传失败');

        if (uploadFiles.value[index]) {
          uploadFiles.value[index].status = 'success';
        }

        return true;
      } catch (error) {
        console.error('上传图片失败:', error);
        if (uploadFiles.value[index]) {
          uploadFiles.value[index].status = 'error';
        }
        return false;
      }
    };

    const uploadAllImages = async (compress) => {
      if (isUploading.value) return;

      isUploading.value = true;

      // 过滤出待上传的文件
      const pendingFiles = uploadFiles.value
          .map((file, index) => ({ file, index }))
          .filter(item => item.file.status === 'pending' || item.file.status === 'error');

      // 依次上传每个文件
      for (const item of pendingFiles) {
          await uploadSingleFile(item.file, item.index, compress);
      }

      isUploading.value = false;

      // 检查是否所有文件都上传成功
      const allSuccess = uploadFiles.value.every(file => file.status === 'success');
      if (allSuccess) {
        alert('所有图片上传成功！');
        closeUploadModal();
        fetchImages();
      } else {
        alert('部分图片上传失败，请检查后重试');
      }
    };

    const uploadEditedImage = async () => {
      if (!editImage.value.file || isUploading.value) return;

      isUploading.value = true;

      try {
        // 将getCropBlob包装成Promise
        const blob = await new Promise((resolve, reject) => {
          cropperRef.value.getCropBlob((blob) => {
            if (blob) {
              resolve(blob)
            } else {
              reject(new Error('获取裁剪图片失败'))
            }
          })
        })
        // 处理文件命名
        const fn = normalizeFileName(editImage.value.file.name.replace(/\.[^/.]+$/, "") + '.jpg')
        const newFileName = fn.normalized
        if(!fn.isValid) {
          console.log(fn.original,"文件名称不规范，已经生成新的名称", newFileName)
        }
        // 创建FormData并上传
        const formData = new FormData()
        const jpgFile = new File([blob], newFileName, { type: 'image/jpeg' })
        formData.append('image', jpgFile)

        const response = await fetch(`${apiUrl}/upload`, {
          method: 'POST',
          body: formData
        })

        if (!response.ok) throw new Error('上传失败')

        // 上传成功处理
        const newImage = {
          id: Date.now(),
          name: newFileName,
          url: URL.createObjectURL(blob),
          size: '240×240'
        }

        images.value.unshift(newImage)
        closeUploadModal()
        alert('图片上传成功！')
        fetchImages();

      } catch (error) {
        console.error('上传编辑图片失败:', error);
        alert('上传失败，请重试');
      } finally {
        isUploading.value = false;
      }
    };



    const deleteImage = async (id) => {
      if (confirm('确定要删除这张图片吗？')) {
        try {
          await fetch(`${apiUrl}/delete?filename=${id}`, {
            method: 'GET'
          });

          // 从列表中移除
          images.value = images.value.filter(image => image.id !== id);
        } catch (error) {
          console.error('删除图片失败:', error);
          alert('删除失败，请重试');
        }
      }
    };

    const deleteAllImage = async () => {
      if (confirm('确定要删除全部图片吗？')) {
        try {
          await fetch(`${apiUrl}/delete_all`, {
            method: 'GET'
          });

          // 清空列表
          images.value = [];
        } catch (error) {
          console.error('删除图片失败:', error);
          alert('删除失败，请重试');
        }
      }
    };

    // 生命周期
    onMounted(() => {
      fetchImages();
    });

    return {
      images,
      previews,
      loading,
      searchQuery,
      showUploadModal,
      isUploading,
      uploadMode,
      isImageIndexUpdating,
      dragover,
      uploadFiles,
      editImage,
      filteredImages,
      cropperRef,
      openUploadModal,
      closeUploadModal,
      triggerFileInput,
      triggerSingleFileInput,
      onFileSelected,
      onSingleFileSelected,
      onDrop,
      removeFile,
      resetFiles,
      resetEdit,
      formatFileSize,
      getStatusText,
      retryUpload,
      uploadAllImages,
      uploadEditedImage,
      deleteImage,
      deleteAllImage,
      realTime,
      updateImageIndex
    };
  }
}
</script>

<style scoped>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.image-manager {
  background-color: #f5f7fa;
  color: #333;
  line-height: 1.6;
  padding: 20px;
  min-height: 100vh;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

header {
  background: linear-gradient(135deg, #6a11cb 0%, #2575fc 100%);
  color: white;
  padding: 30px 40px;
  text-align: center;
}

h1 {
  font-size: 2.5rem;
  margin-bottom: 10px;
  font-weight: 600;
}

.subtitle {
  font-size: 1.1rem;
  opacity: 0.9;
}

.main-content {
  padding: 30px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  flex-wrap: wrap;
  gap: 15px;
}

.search-box {
  flex: 1;
  max-width: 400px;
  position: relative;
}

.search-box input {
  width: 100%;
  padding: 12px 15px 12px 40px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 16px;
  background: #f9f9f9;
  transition: all 0.3s;
}

.search-box input:focus {
  outline: none;
  border-color: #6a11cb;
  background: white;
  box-shadow: 0 0 0 2px rgba(106, 17, 203, 0.1);
}

.search-icon {
  position: absolute;
  left: 15px;
  top: 50%;
  transform: translateY(-50%);
  color: #888;
}

.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 25px;
  margin-top: 20px;
}

.image-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  transition: transform 0.3s, box-shadow 0.3s;
  position: relative;
}

.image-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.image-container {
  width: 100%;
  height: 200px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8f9fa;
}

.image-container img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.image-info {
  padding: 15px;
}

.image-name {
  font-weight: 600;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.image-size {
  color: #666;
  font-size: 14px;
}

.delete-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  background: rgba(244, 67, 54, 0.9);
  color: white;
  border: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s;
}

.image-card:hover .delete-btn {
  opacity: 1;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 800px;
  max-height: 90vh;
  overflow: auto;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.modal-header {
  padding: 20px 25px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #888;
  transition: color 0.3s;
}

.close-btn:hover {
  color: #333;
}

.modal-body {
  padding: 25px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  margin-top: 20px;
}

.btn {
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s;
  border: none;
  font-weight: 500;
}

.btn-secondary {
  background: #f0f0f0;
  color: #333;
}

.btn-secondary:hover {
  background: #e0e0e0;
}

.btn-primary {
  background: #6a11cb;
  color: white;
}

.btn-primary:hover {
  background: #5a0db3;
}

.btn:disabled,.delete-btn:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #666;
}

.empty-state-icon {
  font-size: 60px;
  margin-bottom: 20px;
  opacity: 0.5;
}

.empty-state-text {
  font-size: 18px;
  margin-bottom: 10px;
}

.empty-state-subtext {
  font-size: 14px;
  opacity: 0.7;
}

.loading {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px;
  font-size: 18px;
  color: #666;
}
.upload-btn, .delete-all-btn, .rebuild-btn{
  background: #4CAF50;
  color: white;
  border: none;
  padding: 12px 25px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;
  box-shadow: 0 2px 10px rgba(76, 175, 80, 0.3);
}

.delete-all-btn {
  background: #f44336;
  box-shadow: 0 2px 10px rgba(244, 67, 54, 0.3);
}

.upload-btn:hover, .delete-all-btn:hover, .rebuild-btn:hover{
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.upload-btn:hover,.rebuild-btn:hover{
  background: #45a049;
}


.delete-all-btn:hover {
  background: #d32f2f;
}


.spinner {
  border: 3px solid #f3f3f3;
  border-top: 3px solid #6a11cb;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  animation: spin 1s linear infinite;
  margin-right: 15px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 上传模式选择器 */
.upload-mode-selector {
  display: flex;
  margin-bottom: 20px;
  border-bottom: 1px solid #eee;
}

.mode-btn {
  flex: 1;
  padding: 12px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.3s;
  border-bottom: 3px solid transparent;
}

.mode-btn.active {
  color: #6a11cb;
  border-bottom-color: #6a11cb;
  font-weight: 500;
}

.mode-btn:hover {
  background-color: #f5f7fa;
}

/* 多图上传模式 */
.multi-upload-area {
  border: 2px dashed #6a11cb;
  border-radius: 8px;
  padding: 40px 20px;
  text-align: center;
  margin-bottom: 20px;
  cursor: pointer;
  transition: all 0.3s;
}

.multi-upload-area:hover, .multi-upload-area.dragover {
  background-color: #f9f5ff;
  border-color: #4a0d9e;
}

.upload-icon {
  font-size: 48px;
  color: #6a11cb;
  margin-bottom: 15px;
}

.file-list {
  max-height: 300px;
  overflow-y: auto;
  margin-bottom: 20px;
}

.file-item {
  display: flex;
  align-items: center;
  padding: 12px 15px;
  border-radius: 8px;
  margin-bottom: 10px;
  background: #f9fafc;
  transition: transform 0.2s;
}

.file-item:hover {
  transform: translateX(5px);
  background: #f0f4ff;
}

.file-icon {
  color: #6a11cb;
  font-size: 24px;
  margin-right: 15px;
}

.file-info {
  flex: 1;
}

.file-name {
  font-weight: 500;
  margin-bottom: 5px;
  word-break: break-word;
}

.file-size {
  font-size: 0.8rem;
  color: #777;
}

.file-actions {
  display: flex;
  gap: 10px;
  margin-left: 15px;
}

.action-btn {
  background: none;
  border: none;
  color: #777;
  cursor: pointer;
  font-size: 16px;
  transition: color 0.3s;
}

.action-btn:hover {
  color: #6a11cb;
}

.delete-btn:hover {
  color: #e74c3c;
}

/* 单图编辑模式 */
.edit-upload-area {
  border: 2px dashed #6a11cb;
  border-radius: 8px;
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  margin-bottom: 20px;
}

.edit-upload-area:hover {
  background-color: #f9f5ff;
}


.cropper-container {
  width: 100%;
  height: 400px;
  margin-bottom: 20px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #eee;
}



.preview-image img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.upload-status {
  font-size: 0.8rem;
  margin-top: 5px;
}

@media (max-width: 768px) {
  .gallery {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  }

  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .search-box {
    max-width: 100%;
  }

  .image-manager {
    padding: 10px;
  }

  .image-editor {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .gallery {
    grid-template-columns: 1fr;
  }

  header {
    padding: 20px;
  }

  h1 {
    font-size: 2rem;
  }

  .main-content {
    padding: 20px;
  }
}
</style>