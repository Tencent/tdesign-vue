import { mount } from '@vue/test-utils';
import { Upload } from '..';

describe('Upload.uploadFiles', () => {
  function mountUpload(uploadAllFilesInOneRequest = false) {
    const files = [
      { name: 'first.txt', status: 'waiting' },
      { name: 'second.txt', status: 'waiting' },
      { name: 'finished.txt', status: 'success' },
    ];
    const requestMethod = vi.fn(() => Promise.resolve({
      status: 'success',
      response: { url: '/uploaded.txt' },
    }));
    const wrapper = mount(Upload, {
      propsData: {
        files, requestMethod, uploadAllFilesInOneRequest, autoUpload: false, multiple: true,
      },
    });
    return { files, requestMethod, wrapper };
  }

  it.each([false, true])('uploads only specified files with uploadAllFilesInOneRequest=%s', (uploadAllFilesInOneRequest) => {
    const { files, requestMethod, wrapper } = mountUpload(uploadAllFilesInOneRequest);
    wrapper.vm.uploadFiles([files[0]]);

    expect(requestMethod).toHaveBeenCalledTimes(1);
    expect(requestMethod.mock.calls[0][0].map((file) => file.name)).toEqual(['first.txt']);
  });

  it('uploads all pending files when no list is supplied', () => {
    const { requestMethod, wrapper } = mountUpload(true);
    wrapper.vm.uploadFiles();

    expect(requestMethod.mock.calls[0][0].map((file) => file.name)).toEqual(['first.txt', 'second.txt']);
  });

  it('skips uploading when given an empty list', () => {
    const { requestMethod, wrapper } = mountUpload();
    wrapper.vm.uploadFiles([]);

    expect(requestMethod).not.toHaveBeenCalled();
  });
});
