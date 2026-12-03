# Test cases

| Case                                                    | Expected observation                                                                         |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Persist dark and English then reload                    | Document theme and language restored                                                         |
| Simulate system scheme change in automatic mode         | Page and scene follow the system scheme                                                      |
| Block React entry bundle during startup                 | The head script resolves theme before React                                                  |
| Open the reference page                                 | Product code 12218852 links to WEG, the PDF is accessible, and the page has no bundled model |
| Select a self-contained GLB with known mesh names       | The browser renders the file and synchronizes geometry clicks with accessible mesh selection |
| Zoom and change theme                                   | Camera position and selection stay active                                                    |
| Open broken or externally referenced files              | Validation fails with a readable error and official references remain available              |
| Disable WebGL on a valid local file                     | The file mesh list remains keyboard accessible                                               |
| Tab and run axe on mobile in both themes                | The skip link receives first focus and automated checks pass                                 |
| Start services and request health or restricted details | Health returns the aggregate status and restricted details return 403                        |
